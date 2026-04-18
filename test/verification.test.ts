/**
 * Tests for GPG Verification and DID Resolution modules
 */

import { resolveContributorDID, verifyLinkedPresentation, isGpgKeyLinkedToDid } from "../src/verification/did";
import { formatVerificationSummary } from "../src/verification/gpg";
import { PullRequestVerificationResult } from "../src/types";

describe("DID Resolution", () => {
  it("should return resolved result for registered contributor", async () => {
    const result = await resolveContributorDID("verified-contributor");
    expect(result.resolved).toBe(true);
    expect(result.did).toContain("did:hedera");
    expect(result.method).toBe("did:hedera");
    expect(result.credentialStatus).toBe("valid");
    expect(result.linkedGithubUsername).toBe("verified-contributor");
  });

  it("should return not_found for unregistered contributor", async () => {
    const result = await resolveContributorDID("unknown-user");
    expect(result.resolved).toBe(false);
    expect(result.credentialStatus).toBe("not_found");
    expect(result.did).toBeUndefined();
  });

  it("should verify linked presentation for valid DID", async () => {
    const result = await verifyLinkedPresentation(
      "did:hedera:mainnet:z6MkogR2ZPr4ZGvqmzmST1KQi8PmcuW3bCahJsPNg7bfEYMv_0.0.12345"
    );
    expect(result).toBe(true);
  });

  it("should reject linked presentation for unknown DID", async () => {
    const result = await verifyLinkedPresentation("did:hedera:mainnet:unknown");
    expect(result).toBe(false);
  });

  it("should return false for GPG key linkage (stub)", async () => {
    const result = await isGpgKeyLinkedToDid("ABCD1234", "did:hedera:mainnet:test");
    expect(result).toBe(false);
  });
});

describe("Verification Summary Formatting", () => {
  it("should format a fully verified PR report", () => {
    const result: PullRequestVerificationResult = {
      pullRequestNumber: 42,
      repository: "hiero-ledger/test-repo",
      totalCommits: 2,
      verifiedCommits: 2,
      unverifiedCommits: 0,
      allVerified: true,
      commits: [
        {
          sha: "abc1234567890",
          author: "Test Author",
          email: "test@example.com",
          signed: true,
          verified: true,
          reason: "valid",
          gpgKeyId: "detected",
        },
        {
          sha: "def4567890123",
          author: "Test Author",
          email: "test@example.com",
          signed: true,
          verified: true,
          reason: "valid",
          gpgKeyId: "detected",
        },
      ],
    };

    const summary = formatVerificationSummary(result);
    expect(summary).toContain("✅ All Verified");
    expect(summary).toContain("Total Commits | 2");
    expect(summary).toContain("`abc1234`");
    expect(summary).toContain("`def4567`");
  });

  it("should format a partially verified PR report", () => {
    const result: PullRequestVerificationResult = {
      pullRequestNumber: 43,
      repository: "hiero-ledger/test-repo",
      totalCommits: 2,
      verifiedCommits: 1,
      unverifiedCommits: 1,
      allVerified: false,
      commits: [
        {
          sha: "abc1234567890",
          author: "Signed Author",
          email: "signed@example.com",
          signed: true,
          verified: true,
          reason: "valid",
        },
        {
          sha: "xyz9876543210",
          author: "Unsigned Author",
          email: "unsigned@example.com",
          signed: false,
          verified: false,
          reason: "unsigned",
        },
      ],
    };

    const summary = formatVerificationSummary(result);
    expect(summary).toContain("❌ Unverified Commits Found");
    expect(summary).toContain("Unverified | 1");
  });

  it("should include DID verification when present", () => {
    const result: PullRequestVerificationResult = {
      pullRequestNumber: 44,
      repository: "hiero-ledger/test-repo",
      totalCommits: 1,
      verifiedCommits: 1,
      unverifiedCommits: 0,
      allVerified: true,
      commits: [
        {
          sha: "abc1234567890",
          author: "DID Author",
          email: "did@example.com",
          signed: true,
          verified: true,
          reason: "valid",
        },
      ],
      didVerification: {
        resolved: true,
        did: "did:hedera:mainnet:test123",
        method: "did:hedera",
        credentialStatus: "valid",
      },
    };

    const summary = formatVerificationSummary(result);
    expect(summary).toContain("DID Verification");
    expect(summary).toContain("did:hedera:mainnet:test123");
    expect(summary).toContain("did:hedera");
  });
});
