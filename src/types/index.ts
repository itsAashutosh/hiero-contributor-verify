/**
 * Contributor Identity Verification Types
 *
 * Type definitions for the Hiero Contributor Identity Verification
 * GitHub App prototype. These types model the verification pipeline
 * from commit-level GPG checks through DID-based identity resolution.
 */

/** Result of verifying a single commit's GPG signature */
export interface CommitVerificationResult {
  sha: string;
  author: string;
  email: string;
  signed: boolean;
  verified: boolean;
  reason: string;
  gpgKeyId?: string;
}

/** Aggregated result for an entire pull request */
export interface PullRequestVerificationResult {
  pullRequestNumber: number;
  repository: string;
  totalCommits: number;
  verifiedCommits: number;
  unverifiedCommits: number;
  allVerified: boolean;
  commits: CommitVerificationResult[];
  didVerification?: DIDVerificationResult;
}

/** Result of DID-based identity verification (stub for future Heka integration) */
export interface DIDVerificationResult {
  resolved: boolean;
  did?: string;
  method?: string;
  linkedGithubUsername?: string;
  credentialStatus?: "valid" | "expired" | "revoked" | "not_found";
  verifiablePresentation?: {
    verified: boolean;
    credentialSubject?: Record<string, unknown>;
  };
}

/** Configuration for the verification app */
export interface VerificationConfig {
  /** Whether to require all commits to be GPG-signed */
  requireGpgSignature: boolean;
  /** Whether to attempt DID resolution (future: Heka integration) */
  enableDidVerification: boolean;
  /** Mock DID registry for prototype demonstration */
  didRegistryUrl?: string;
}

/** GitHub Check Run conclusion values */
export type CheckConclusion = "success" | "failure" | "neutral" | "skipped";
