# ADR-001: Initial architecture

**Status:** Proposed (blueprint recommendation, not approved)

**Context:** Five-hour prototype, three people, needs correct stock handling and trusted pickup.

## 1. Architecture style
- **Decision:** Modular monolith in Next.js.
- **Alternatives:** Separate API server; microservices.
- **Consequences:** One deployment; module boundaries rely on discipline.
- **Security:** Server/client boundary must be enforced (`server-only` imports).

## 2. Database
- **Decision:** Supabase PostgreSQL.
- **Alternatives:** Firebase; MongoDB; self-hosted Postgres.
- **Consequences:** Transactions and constraints; vendor coupling.
- **Security:** RLS must be enabled and tested; secret key bypasses it.

## 3. Authentication and authorization
- **Decision:** Supabase Auth; role in `profiles`; server checks plus RLS.
- **Alternatives:** Auth.js; role in user-editable metadata (rejected: forgeable).
- **Consequences:** Two layers to keep consistent.
- **Security:** Signup cannot create admins.

## 4. AI extraction
- **Decision:** Server-side OpenAI structured output, validated with Zod, donor confirms.
- **Alternatives:** Regex parsing; form only.
- **Consequences:** Cost and latency; manual path required.
- **Security:** Prompt injection limited by giving the model no tools.

## 5. QR token
- **Decision:** Opaque 256-bit random token, SHA-256 at rest, 30-minute TTL, single use, consumed at scan.
- **Alternatives:** Signed JWT (harder to revoke); encoding the claim ID only (guessable if leaked).
- **Consequences:** Raw token cannot be re-displayed; reissue instead.
- **Security:** A screenshot works until used or expired; donor checks the claimer.

## 6. Inventory reservation
- **Decision:** Conditional `UPDATE` plus claim insert in one database function.
- **Alternatives:** Read-then-write in application (races); explicit `FOR UPDATE`; serializable isolation.
- **Consequences:** Logic lives in SQL and needs database tests.
- **Security:** `security definer` requires its own authorization checks and empty `search_path`.

## 7. Maps
- **Decision:** Google Maps Platform; donor confirms pin.
- **Alternatives:** OpenStreetMap with Leaflet; text address only.
- **Consequences:** Billing account and quotas.
- **Security:** Separate, restricted browser and server keys.
