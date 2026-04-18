/**
 * Hiero Contributor Identity Verification — GitHub App
 *
 * A prototype GitHub App for verifying contributor identity in Hiero
 * open-source repositories using GPG signatures and Decentralized
 * Identifiers (DIDs).
 *
 * This prototype demonstrates the verification flow proposed in the
 * LF Decentralized Trust Mentorship project:
 * "Hiero: Contributor Identity Verification Prototype"
 *
 * Architecture:
 * 1. PR webhook → Extract commits
 * 2. GPG verification → Check each commit's signature
 * 3. DID resolution (stub) → Look up contributor DID via Heka
 * 4. Status check → Report verification results back to GitHub
 *
 * Future integration points:
 * - Heka Identity Platform for credential issuance/verification
 * - hiero-did-sdk-js for Hedera DID resolution
 * - OID4VP for Verifiable Presentation verification
 * - SD-JWT VC format for credential parsing
 *
 * @see https://github.com/LF-Decentralized-Trust-Mentorships/mentorship-program/issues/87
 * @see https://github.com/hiero-ledger/heka-identity-platform
 * @see https://github.com/hiero-ledger/hiero-did-sdk-js
 *
 * @author Aashutosh Pandey <pandeyaashu0005@gmail.com>
 * @license Apache-2.0
 */

import { Probot } from "probot";
import { handlePullRequest } from "./handlers/pullRequest";

export default (app: Probot): void => {
  app.log.info("🔐 Hiero Contributor Identity Verification App loaded");

  // Listen for pull request events
  app.on(
    ["pull_request.opened", "pull_request.synchronize"],
    async (context) => {
      await handlePullRequest(context);
    }
  );

  // Health check — log when the app receives any event
  app.onAny(async (context) => {
    app.log.debug(`Received event: ${context.name}`);
  });
};
