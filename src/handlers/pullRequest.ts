/**
 * Pull Request Webhook Handler
 *
 * Handles `pull_request.opened` and `pull_request.synchronize` events
 * to verify contributor identity through GPG signature checking and
 * DID resolution.
 *
 * Verification Flow:
 * 1. PR opened/updated → webhook triggered
 * 2. Fetch all commits in the PR
 * 3. Verify GPG signatures on each commit
 * 4. Attempt DID resolution for the PR author (stub)
 * 5. Create a GitHub Check Run with the verification report
 */

import { Context } from "probot";
import { verifyPullRequestCommits, formatVerificationSummary } from "../verification/gpg";
import { resolveContributorDID } from "../verification/did";
import { CheckConclusion, VerificationConfig } from "../types";

/** Default verification configuration */
const DEFAULT_CONFIG: VerificationConfig = {
  requireGpgSignature: true,
  enableDidVerification: true,
};

/**
 * Handle pull request events and run identity verification.
 *
 * This handler creates a GitHub Check Run that reports:
 * - GPG signature verification status for each commit
 * - DID-based identity resolution status (when available)
 *
 * @param context - Probot webhook context for pull_request events
 */
export async function handlePullRequest(
  context: Context<"pull_request">
): Promise<void> {
  const { pull_request: pr, repository } = context.payload;
  const owner = repository.owner.login;
  const repo = repository.name;
  const headSha = pr.head.sha;

  context.log.info(
    `Verifying PR #${pr.number} in ${owner}/${repo} (head: ${headSha.substring(0, 7)})`
  );

  // Create an in-progress check run
  const checkRun = await context.octokit.rest.checks.create({
    owner,
    repo,
    name: "Hiero Contributor Identity Verification",
    head_sha: headSha,
    status: "in_progress",
    started_at: new Date().toISOString(),
    output: {
      title: "Verifying contributor identity...",
      summary: "Checking GPG signatures and resolving contributor DID.",
    },
  });

  try {
    // Step 1: Verify GPG signatures on all commits
    const verificationResult = await verifyPullRequestCommits(
      context,
      owner,
      repo,
      pr.number
    );

    // Step 2: Attempt DID resolution for the PR author
    if (DEFAULT_CONFIG.enableDidVerification && pr.user?.login) {
      const didResult = await resolveContributorDID(pr.user.login);
      verificationResult.didVerification = didResult;
    }

    // Step 3: Determine check conclusion
    let conclusion: CheckConclusion;
    let title: string;

    if (verificationResult.allVerified) {
      conclusion = "success";
      title = `✅ All ${verificationResult.totalCommits} commit(s) verified`;
    } else if (verificationResult.verifiedCommits > 0) {
      conclusion = "failure";
      title = `❌ ${verificationResult.unverifiedCommits} of ${verificationResult.totalCommits} commit(s) unverified`;
    } else {
      conclusion = "failure";
      title = `❌ No verified commits found (${verificationResult.totalCommits} total)`;
    }

    // Add DID info to title if resolved
    if (verificationResult.didVerification?.resolved) {
      title += ` | DID: ${verificationResult.didVerification.method}`;
    }

    // Step 4: Update the check run with results
    const summary = formatVerificationSummary(verificationResult);

    await context.octokit.rest.checks.update({
      owner,
      repo,
      check_run_id: checkRun.data.id,
      status: "completed",
      conclusion,
      completed_at: new Date().toISOString(),
      output: {
        title,
        summary,
      },
    });

    context.log.info(
      `PR #${pr.number} verification complete: ${conclusion} (${verificationResult.verifiedCommits}/${verificationResult.totalCommits} verified)`
    );
  } catch (error) {
    // Report error in check run
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    context.log.error(`Verification failed for PR #${pr.number}: ${errorMessage}`);

    await context.octokit.rest.checks.update({
      owner,
      repo,
      check_run_id: checkRun.data.id,
      status: "completed",
      conclusion: "failure",
      completed_at: new Date().toISOString(),
      output: {
        title: "⚠️ Verification Error",
        summary: `An error occurred during verification: ${errorMessage}`,
      },
    });
  }
}
