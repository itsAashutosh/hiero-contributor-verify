/**
 * GPG Signature Verification Module
 *
 * Verifies GPG signatures on pull request commits using the GitHub API.
 * This module checks that each commit in a PR is cryptographically signed,
 * which is a prerequisite for the DID-based identity verification flow.
 *
 * In the full Hiero Contributor Identity Verification system, GPG keys
 * would be linked to contributor DIDs via the Heka Identity Platform.
 */

import { Context } from "probot";
import { CommitVerificationResult, PullRequestVerificationResult } from "../types";

/**
 * Verify all commits in a pull request for GPG signatures.
 *
 * Fetches each commit via the GitHub API and inspects the `verification`
 * field to determine if the commit was signed and if the signature is valid.
 *
 * @param context - Probot webhook context
 * @param owner - Repository owner
 * @param repo - Repository name
 * @param pullNumber - Pull request number
 * @returns Aggregated verification result for the entire PR
 */
export async function verifyPullRequestCommits(
  context: Context<"pull_request">,
  owner: string,
  repo: string,
  pullNumber: number
): Promise<PullRequestVerificationResult> {
  const commits = await context.octokit.rest.pulls.listCommits({
    owner,
    repo,
    pull_number: pullNumber,
    per_page: 100,
  });

  const commitResults: CommitVerificationResult[] = [];

  for (const commit of commits.data) {
    // Fetch full commit details (includes verification info)
    const fullCommit = await context.octokit.rest.git.getCommit({
      owner,
      repo,
      commit_sha: commit.sha,
    });

    const verification = fullCommit.data.verification;
    const result: CommitVerificationResult = {
      sha: commit.sha,
      author: commit.commit?.author?.name ?? "Unknown",
      email: commit.commit?.author?.email ?? "Unknown",
      signed: verification?.signature !== null && verification?.signature !== undefined,
      verified: verification?.verified ?? false,
      reason: verification?.reason ?? "unknown",
      gpgKeyId: extractGpgKeyId(verification?.signature ?? null),
    };

    commitResults.push(result);
  }

  const verifiedCount = commitResults.filter((c) => c.verified).length;

  return {
    pullRequestNumber: pullNumber,
    repository: `${owner}/${repo}`,
    totalCommits: commitResults.length,
    verifiedCommits: verifiedCount,
    unverifiedCommits: commitResults.length - verifiedCount,
    allVerified: verifiedCount === commitResults.length,
    commits: commitResults,
  };
}

/**
 * Extract GPG Key ID from a signature string.
 * This is a simplified extraction — in production, a full PGP packet
 * parser would be used.
 */
function extractGpgKeyId(signature: string | null): string | undefined {
  if (!signature) return undefined;
  // GPG signatures contain the key ID in the packet header
  // For prototype purposes, we return a truncated identifier
  const match = signature.match(/-----BEGIN PGP SIGNATURE-----/);
  return match ? "detected" : undefined;
}

/**
 * Format verification results into a human-readable summary
 * suitable for posting as a GitHub Check Run output.
 */
export function formatVerificationSummary(
  result: PullRequestVerificationResult
): string {
  const lines: string[] = [];

  lines.push(`## Contributor Identity Verification Report`);
  lines.push(``);
  lines.push(
    `| Metric | Value |`
  );
  lines.push(`|--------|-------|`);
  lines.push(`| Total Commits | ${result.totalCommits} |`);
  lines.push(`| Verified (GPG) | ${result.verifiedCommits} |`);
  lines.push(`| Unverified | ${result.unverifiedCommits} |`);
  lines.push(`| Status | ${result.allVerified ? "✅ All Verified" : "❌ Unverified Commits Found"} |`);
  lines.push(``);

  lines.push(`### Commit Details`);
  lines.push(``);
  lines.push(`| SHA | Author | Signed | Verified | Reason |`);
  lines.push(`|-----|--------|--------|----------|--------|`);

  for (const commit of result.commits) {
    const shortSha = commit.sha.substring(0, 7);
    const signedIcon = commit.signed ? "✅" : "❌";
    const verifiedIcon = commit.verified ? "✅" : "❌";
    lines.push(
      `| \`${shortSha}\` | ${commit.author} | ${signedIcon} | ${verifiedIcon} | ${commit.reason} |`
    );
  }

  if (result.didVerification) {
    lines.push(``);
    lines.push(`### DID Verification`);
    lines.push(``);
    if (result.didVerification.resolved) {
      lines.push(`- **DID:** \`${result.didVerification.did}\``);
      lines.push(`- **Method:** \`${result.didVerification.method}\``);
      lines.push(`- **Credential Status:** ${result.didVerification.credentialStatus}`);
    } else {
      lines.push(`- ℹ️ No DID found for this contributor. [Learn more about Hiero DID verification](https://github.com/hiero-ledger/heka-identity-platform)`);
    }
  }

  return lines.join("\n");
}
