# Hiero Contributor Identity Verification — GitHub App Prototype

A GitHub App that verifies contributor identity in [Hiero](https://github.com/hiero-ledger) repositories using **GPG signatures** and **Decentralized Identifiers (DIDs)**.

> **Status:** Prototype — built as part of the [LF Decentralized Trust Mentorship Program](https://github.com/LF-Decentralized-Trust-Mentorships/mentorship-program/issues/87).

## Problem

Open source contribution workflows face multiple identity risks:
- **Commit author spoofing** — Git allows arbitrary `user.name` and `user.email`
- **Fragmented identity** — Contributors are identified differently across projects
- **No cryptographic trust** — Platform accounts alone cannot prove contributor identity
- **AI-driven impersonation** — Agentic AI can flood projects with low-quality contributions under false identities

## Solution

This prototype implements a **two-layer verification approach**:

1. **GPG Signature Verification** — Checks that every commit in a PR is cryptographically signed
2. **DID-Based Identity Resolution** (stub) — Resolves contributor identity via Decentralized Identifiers, with integration points for the [Heka Identity Platform](https://github.com/hiero-ledger/heka-identity-platform)

## Architecture

```mermaid
flowchart TD
    A[Pull Request Opened/Updated] --> B[GitHub Webhook]
    B --> C[Hiero Contributor Verify App]
    C --> D[GPG Signature Verification]
    C --> E[DID Resolution Stub]
    
    D --> D1[Fetch PR Commits]
    D1 --> D2[Check Verification Field]
    D2 --> D3[Extract GPG Key ID]
    
    E --> E1[Lookup GitHub Username]
    E1 --> E2[Query Heka Registry]
    E2 --> E3[Resolve DID Document]
    E3 --> E4[Verify Linked VP]
    
    D3 --> F[Generate Report]
    E4 --> F
    
    F --> G[Create GitHub Check Run]
    G --> H{All Verified?}
    H -->|Yes| I[✅ Check Passed]
    H -->|No| J[❌ Check Failed]
    
    style E fill:#f9f,stroke:#333,stroke-dasharray: 5 5
    style E1 fill:#f9f,stroke:#333,stroke-dasharray: 5 5
    style E2 fill:#f9f,stroke:#333,stroke-dasharray: 5 5
    style E3 fill:#f9f,stroke:#333,stroke-dasharray: 5 5
    style E4 fill:#f9f,stroke:#333,stroke-dasharray: 5 5
```

> Dashed nodes represent the **DID resolution stub** — future integration with Heka Identity Platform.

### Contributor Onboarding Flow (Future)

```mermaid
sequenceDiagram
    participant C as Contributor
    participant H as Heka Identity Platform
    participant W as Cloud Wallet
    participant VDR as Hedera (VDR)
    
    C->>H: Login with GitHub OAuth
    H->>W: Create cloud wallet
    H->>VDR: Create DID (did:hedera)
    C->>H: Link GPG key (with proof of ownership)
    H->>W: Store GPG-DID linkage
    H->>W: Issue Verifiable Credential
    H->>VDR: Anchor VC via issuer DID
    Note over C,VDR: Linked VP added to DID Document
```

### PR Verification Flow (Future)

```mermaid
sequenceDiagram
    participant PR as Pull Request
    participant App as GitHub App
    participant GH as GitHub API
    participant Heka as Heka Registry
    participant DID as DID Resolver
    
    PR->>App: Webhook: pull_request.opened
    App->>GH: Fetch PR commits
    GH-->>App: Commit data + verification
    App->>App: Verify GPG signatures
    App->>Heka: Lookup contributor DID
    Heka-->>App: Contributor DID
    App->>DID: Resolve DID Document
    DID-->>App: DID Document + Linked VP
    App->>App: Verify VP + credential status
    App->>GH: Create Check Run (pass/fail)
```

## Project Structure

```
hiero-contributor-verify/
├── src/
│   ├── app.ts                    # Probot app entry point
│   ├── handlers/
│   │   └── pullRequest.ts        # PR webhook handler
│   ├── verification/
│   │   ├── gpg.ts                # GPG signature verification
│   │   └── did.ts                # DID resolution stub (Heka integration point)
│   └── types/
│       └── index.ts              # TypeScript type definitions
├── test/
│   └── verification.test.ts      # Unit tests
├── package.json
├── tsconfig.json
└── README.md
```

## Setup & Development

### Prerequisites
- Node.js 18+
- A [GitHub App](https://docs.github.com/en/developers/apps/building-github-apps) with the following permissions:
  - **Checks:** Read & Write
  - **Pull Requests:** Read
  - **Contents:** Read

### Installation

```bash
# Clone the repository
git clone https://github.com/itsAashutosh/hiero-contributor-verify.git
cd hiero-contributor-verify

# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test
```

### Running Locally

```bash
# Start the app with Probot's built-in server
npm start

# Or use smee.io for webhook delivery during development
npx smee -u https://smee.io/YOUR_CHANNEL -t http://localhost:3000/api/github/webhooks
```

### Environment Variables

```bash
APP_ID=<your-github-app-id>
PRIVATE_KEY=<path-to-private-key.pem>
WEBHOOK_SECRET=<your-webhook-secret>
```

## Running Tests

```bash
npm test
```

Tests cover:
- DID resolution for registered and unregistered contributors
- Linked Verifiable Presentation verification
- GPG key linkage checks
- Verification report formatting

## Standards & Technologies

| Standard / Technology | Role |
|----------------------|------|
| [W3C DIDs v1.0](https://www.w3.org/TR/did-core/) | Contributor identity anchoring |
| [W3C VCs v2.0](https://www.w3.org/TR/vc-data-model-2.0/) | Contributor credential format |
| [OID4VP](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html) | Verifiable Presentation protocol |
| [OID4VCI](https://openid.net/specs/openid-4-verifiable-credential-issuance-1_0.html) | Credential issuance protocol |
| [SD-JWT VC](https://datatracker.ietf.org/doc/draft-ietf-oauth-sd-jwt-vc/) | Selective disclosure credential format |
| [Hedera DID Method](https://github.com/hiero-ledger/hiero-did-sdk-js) | DID method for Hedera network |
| [Probot](https://probot.github.io/) | GitHub App framework |
| GPG / PGP | Commit signature verification |

## Future Work

- [ ] **Heka Identity Platform integration** — Replace mock DID registry with actual Heka API calls
- [ ] **OID4VP verification** — Implement full Verifiable Presentation verification
- [ ] **SD-JWT VC parsing** — Extract and validate selective disclosure credentials
- [ ] **GPG-DID linkage** — Verify cryptographic binding between GPG keys and DIDs
- [ ] **Repository configuration** — Per-repo YAML config for verification rules
- [ ] **Caching & performance** — Cache DID resolution results
- [ ] **Multi-repo deployment** — Deploy across Hiero repositories

## Related Projects

- [Heka Identity Platform](https://github.com/hiero-ledger/heka-identity-platform) — Decentralized identity solution for the Hiero ecosystem
- [Hiero DID SDK (JS)](https://github.com/hiero-ledger/hiero-did-sdk-js) — TypeScript SDK for Hedera DIDs
- [SDK Collaboration Hub](https://github.com/hiero-ledger/sdk-collaboration-hub) — Cross-SDK collaboration for Hiero
- [LFX Mentorship: Contributor Identity Verification](https://github.com/LF-Decentralized-Trust-Mentorships/mentorship-program/issues/87) — Mentorship project proposal

## License

[Apache-2.0](LICENSE)
