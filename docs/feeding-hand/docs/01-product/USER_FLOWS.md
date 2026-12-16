# User Flows

Proposed behaviour. Endpoint contracts: [API](../04-technical/API_SPECIFICATION.md).

## Donor registration and verification
```mermaid
flowchart TD
  A[Sign up and choose Donor] --> B[Server creates profile: unverified]
  B --> C[Verification email]
  C --> D{Link used?}
  D -->|No| E[Can sign in, cannot publish]
  D -->|Yes| F[contact_verified]
  F --> G{Organisation review wanted?}
  G -->|Yes| H[Submit details] --> I{Admin decision}
  I -->|Approve| J[organisation_reviewed]
  I -->|Reject| K[Stays contact_verified, reason shown]
  G -->|No| L[Donor dashboard]
  J --> L
  K --> L
```
Login: email and password → session cookie → redirect by server-read role. Failed logins show one generic message.

## Claimer registration and verification
```mermaid
flowchart TD
  A[Sign up and choose Claimer] --> B[Profile: unverified]
  B --> C{Email verified?}
  C -->|No| D[Browse only]
  C -->|Yes| E[contact_verified: can reserve]
  E --> F{Student or NGO evidence?}
  F -->|Yes| G[Admin review] --> H[organisation_reviewed or rejected]
  F -->|No| I[Claimer feed]
  H --> I
```

## Create a donation: AI extraction and clarification
```mermaid
flowchart TD
  A[Donor types message] --> B[POST /api/ai/extract]
  B --> C{AI available and output valid?}
  C -->|No| M[Manual form, text preserved]
  C -->|Yes| D{Fields missing or ambiguous?}
  D -->|Yes| E[Show questions] --> F[Donor answers or fills field] --> G[Editable preview]
  D -->|No| G
  M --> G
  G --> H{Donor confirms?}
  H -->|Edit| G
  H -->|Yes| I[Listing saved: pending_confirmation]
```
Answers can be typed straight into fields; a second AI call is not required.

## Location confirmation
```mermaid
flowchart TD
  A[Address text] --> B[Place suggestions or geocoding]
  B --> C{Result?}
  C -->|No| D[Edit address or drop pin manually]
  C -->|Yes| E[Show address and pin]
  D --> E
  E --> F{Pin correct?}
  F -->|No| G[Drag pin or edit] --> E
  F -->|Yes| H[Save coordinates and confirmation time]
```

## Publication
```mermaid
flowchart TD
  A[pending_confirmation] --> B[Donor taps Publish]
  B --> C{All BR-01 fields, pin, future cutoffs, donor verified?}
  C -->|No| D[Show what is missing]
  C -->|Yes| E[active] --> F[Visible in claimer feed]
```

## Browse and reserve
```mermaid
flowchart TD
  A[Feed] --> B[Filter or open listing]
  B --> C[Choose quantity and confirm]
  C --> D[Atomic reservation]
  D --> E{Stock and status OK?}
  E -->|No| F[Show remaining quantity or unavailable]
  E -->|Yes| G[Claim: reserved, exact location shown]
  G --> H{Last portions?}
  H -->|Yes| I[Listing: full]
```

## Pickup, verification and receipt
```mermaid
flowchart TD
  A[Claimer opens claim and shows QR] --> B[Donor scans or pastes code]
  B --> C{Token, claim, listing, donor all valid?}
  C -->|No| D[Reject with safe message]
  C -->|Yes| E[Token consumed, claim pickup_pending]
  E --> F[Donor hands over and confirms]
  E --> G[Claimer confirms receipt]
  F --> H{Both recorded?}
  G --> H
  H -->|No| I[Show who is pending]
  H -->|Yes| J[collected, dashboards update]
```
QR generation: the claimer presses **Show pickup code**; a new code revokes the previous one. It lasts 30 minutes or until the collection deadline, whichever is sooner.

## Cancel a claim
```mermaid
flowchart TD
  A[Claimer cancels] --> B{Status reserved?}
  B -->|No| C[Refuse]
  B -->|Yes| D[cancelled, token revoked, stock restored]
  D --> E{Listing was full and still valid?}
  E -->|Yes| F[active]
```

## Expiry
```mermaid
flowchart TD
  A[Scheduled job or any read/write] --> B{Deadline or expiry passed?}
  B -->|Yes| C[Listing expired]
  C --> D[reserved claims expired, tokens revoked]
```
A claim already in `pickup_pending` is left for confirmation or admin review.

## Admin verification and moderation
```mermaid
flowchart TD
  A[Admin queue] --> B{Item}
  B -->|Verification| C[Review evidence] --> D[Approve or reject with note]
  B -->|Report| E[Inspect listing, claim, events] --> F[Resolve or dismiss]
  D --> G[Audit event]
  F --> G
```
Account suspension is not specified yet (open question in [DECISIONS](../05-ai-agents/DECISIONS.md)).
