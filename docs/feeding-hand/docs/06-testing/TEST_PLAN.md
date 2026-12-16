# Test Plan

No tests exist and none have been run.

## Objectives and scope
Prove stock is never oversold, only authorized people act, tokens cannot be replayed, and the core journey works with and without AI. Out of scope: provider internals.

| Level | Tool | Focus |
|---|---|---|
| Unit | Vitest | Schemas, time resolution, state transitions |
| Integration | Vitest + local Supabase | Services; mocked OpenAI and Google |
| API | Vitest or Playwright request | Status codes, authorization, idempotency |
| Database | pgTAP (`supabase test db`) | Constraints, functions, RLS per role |
| Security | Automated cases plus review | IDOR, escalation, replay, secret scan, `npm audit` |
| UI | Playwright + manual | States, 360 px, keyboard, accessibility check |
| End to end | Playwright | Core journey |
| Performance | Load script (tool TBD) | Concurrent reservation; feed p95 |
| Regression | All automated suites in CI | Every change |

Concurrency tests must use separate database connections released together and repeat many times.

## Environment and data
Local Supabase; preview deployment for device tests. Seed: two donors, two claimers, one unverified user, one admin, listings with 10 portions and an expired one. No real personal data.

## Exit criteria
All P0 cases pass, no open critical security defect, demo rehearsed on the real device, manual fallback verified.

## Traceability
Implementation status for every row: **not implemented**.

| Requirement | Design | Architecture | API / database | Module | Tests |
|---|---|---|---|---|---|
| FR-001 | Sign up | Auth flow | Supabase Auth, `profiles` | Auth | TC-001, 002 |
| FR-002 | Compose | Extraction | `/api/ai/extract` | AI | TC-005, 007 |
| FR-003 | Review | Extraction | `/api/listings` | AI, Listings | TC-006, 009 |
| FR-004 | Map | Location | `/location`, `listings` | Location | TC-010 |
| FR-005 | Explore | Feed | GET listings, view | Listings | TC-011 |
| FR-006 | Reserve | Reservation | `/api/claims`, `reserve_portions` | Claims | TC-013 to 015 |
| FR-007 | QR, Verify | QR flow | `/qr`, `/verify`, `pickup_tokens` | QR | TC-016 to 020 |
| FR-008 | Claim status | Confirmation | `/confirm` | Confirmation | TC-021 to 023 |
| FR-009 | Dashboards | Analytics | `/api/dashboard` | Analytics | TC-024 |
| FR-010 | Admin queue | Admin | admin routes, `verifications` | Admin | TC-003, 004, 025 |
| FR-011 | Audit view | Admin | `audit_logs` | Admin | TC-029 |
| FR-012 | My claim | State machine | `/claims/:id/cancel` | Claims | TC-026 |
| FR-013 | My listings | State machine | `/listings/:id/cancel` | Listings | TC-027 |
| FR-014 | Status badges | Expiry | `expire_due` | Listings | TC-012 |
| FR-015 | Manual form | Fallback | `/api/listings` | Listings | TC-008 |
| FR-016 | Reports | Admin | `/api/reports` | Admin | TC-028 |
| FR-017 | Filters | Feed | GET listings | Listings | TC-030 |
| FR-018 | Profile | Auth | `/api/profile` | Auth | TC-031 |
| NFR-001, 007 | Safe errors | Security | RLS | All | TC-002, 032 |
| NFR-002 | - | Reservation | Function | Claims | TC-014 |
| NFR-003 | Fallbacks | Failure handling | 503 codes | AI, Location | TC-008 |
| NFR-004, 005 | UI/UX | - | - | UI | TC-033 |
| NFR-006 | Pagination | Scalability | Indexes | Listings | TC-034 |
| NFR-008 | - | ADRs | Migrations | All | Code review |
