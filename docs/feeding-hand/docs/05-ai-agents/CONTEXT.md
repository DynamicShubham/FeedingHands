# Project Context

Read this before any substantial task. Keep it short and current.

## What it is
Feeding Hand connects surplus-food donors (canteens, restaurants, event organisers, institutions) with claimers (students, NGOs, community groups, individuals). Admins verify users and monitor activity.

## Implementation status (as of 2026-12-16)
Nothing is implemented. The only source was the hackathon blueprint (`Hackathon_Explanation_Docs_Feeding_Hand.docx`, v1.0). Target: a five-hour prototype by a three-person team.

## Stack (proposed)
Next.js, TypeScript, Tailwind, shadcn/ui, Supabase, OpenAI, Google Maps, Zod, Vitest, Playwright, Vercel. See [ADR-001](../03-architecture/ADR/ADR-001-initial-architecture.md).

## Planned structure
`src/{app,components,features,lib,services,types,tests}`, `supabase/{migrations,tests}`, `docs/`.

## Core workflow
Register and verify contact → describe food → AI extracts → clarify → donor edits and confirms → geocode → donor confirms pin → publish → claimer reserves (atomic) → QR issued → donor verifies → donor confirms handover and claimer confirms receipt → collected.

## Data (proposed)
`profiles, donor_profiles, claimer_profiles, listings, claims, pickup_tokens, claim_confirmations, verifications, reports, audit_logs, idempotency_keys`. See [database design](../03-architecture/DATABASE_DESIGN.md).

## States
- Listing: `draft → pending_confirmation → active ↔ full`; end states `expired`, `cancelled`.
- Claim: `reserved → pickup_pending → collected`; end states `cancelled`, `expired`.

## API
Route handlers under `/api`. See [API specification](../04-technical/API_SPECIFICATION.md). None exist yet.

## Security constraints
Server authorization plus RLS; no client stock writes; hashed single-use tokens; AI output untrusted. See [SECURITY](../04-technical/SECURITY.md).

## Decisions that shape code
- A QR scan moves a claim to `pickup_pending`, not `collected`.
- `collection_deadline` and `food_expiry` are separate and both required to publish.
- Exact address and pin are visible only to the owner, claim holders and admins (proposed).

## Known limitations and open items
Organisation verification is manual; no notifications, delivery or payments. Open questions are in [DECISIONS.md](DECISIONS.md).

## Next priorities
Scaffold, migrations with RLS, auth, listing flow, reservation, QR. See [TASKS.md](TASKS.md).
