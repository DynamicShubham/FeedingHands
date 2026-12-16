# System Architecture (Proposed)

Component list is in [HLD](HLD.md). This covers interaction.

## Request lifecycle
Browser → route handler → rate limit → session check → role and ownership check → Zod validation → service → database (user-scoped client, or `rpc` to a transaction function) → mapped response. UI never calls privileged operations directly.

## Authentication
```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant S as Supabase Auth
  participant D as Database
  B->>N: Sign in
  N->>S: Verify credentials
  S-->>N: Session
  N-->>B: HttpOnly session cookies
  B->>N: Request
  N->>S: Validate user token
  N->>D: Read role from profiles
  N-->>B: Allowed response or 401/403
```

## Donation creation, extraction and location
```mermaid
sequenceDiagram
  participant D as Donor
  participant N as API
  participant O as OpenAI
  participant G as Google Geocoding
  participant DB as Database
  D->>N: POST /api/ai/extract
  N->>O: Message and strict schema
  alt valid output
    O-->>N: Fields
    N-->>D: Draft and questions
  else error, timeout, invalid
    N-->>D: AI_UNAVAILABLE, use manual form
  end
  D->>N: POST /api/listings (confirmed fields)
  N->>DB: Insert pending_confirmation
  D->>N: POST /api/listings/:id/location (address)
  N->>G: Geocode
  N-->>D: Candidate pin
  D->>N: Same endpoint, confirmed coordinates
  N->>DB: Save pin and location_confirmed_at
  D->>N: POST /api/listings/:id/publish
  N->>DB: publish_listing()
  DB-->>D: active
```

## Reservation
```mermaid
sequenceDiagram
  participant C as Claimer
  participant N as API
  participant DB as Database
  C->>N: POST /api/claims (Idempotency-Key)
  N->>DB: reserve_portions()
  Note over DB: conditional UPDATE locks the row, then INSERT claim
  alt row updated
    DB-->>N: claim
    N-->>C: 201
  else no row
    N-->>C: 409 INSUFFICIENT_STOCK or LISTING_UNAVAILABLE
  end
```

## QR generation and verification
```mermaid
sequenceDiagram
  participant C as Claimer
  participant N as API
  participant DB as Database
  participant D as Donor
  C->>N: POST /api/claims/:id/qr
  N->>N: 32 random bytes, SHA-256
  N->>DB: revoke old, store hash and expiry
  N-->>C: payload shown once as QR
  C-->>D: shows QR
  D->>N: POST /api/claims/:id/verify
  N->>DB: verify_pickup(claim, hash)
  Note over DB: consume token and set pickup_pending in one transaction
  alt valid
    N-->>D: claim summary
  else invalid, expired, used, not owner
    N-->>D: error
  end
```

## Collection confirmation
```mermaid
sequenceDiagram
  participant D as Donor
  participant C as Claimer
  participant N as API
  participant DB as Database
  D->>N: POST /api/claims/:id/confirm (handover)
  N->>DB: confirm_claim()
  C->>N: POST /api/claims/:id/confirm (receipt)
  N->>DB: confirm_claim()
  Note over DB: both present, so status = collected, once
  N-->>D: status
  N-->>C: status
```

## Failure handling
| Failure | Behaviour |
|---|---|
| OpenAI down/slow | Timeout (proposed 10 s), manual form |
| Geocoding down | Listing stays unpublished; retry |
| Retry after lost response | Idempotency key returns original result |
| Database error | Transaction rolls back; generic 500 with request ID |
| Missed expiry job | Every reserve, verify and feed query also filters on cutoffs |
| One party never confirms | Stays `pickup_pending`; resolution rule is open |

## Scalability
Index feed columns, paginate, keep handlers stateless. Row locks serialise claims per listing only, which is acceptable. A distributed rate-limit store is needed on serverless hosting; in-memory counters do not work across instances. Split services only on measured need.
