# Feeding Hand: Agent Instructions

Feeding Hand is an AI-assisted surplus-food rescue platform with donor, claimer and admin roles.

**Status: pre-implementation.** No application code, migrations or tests existed when these docs were written. Everything in `docs/` is a proposed design until code proves otherwise.

## Before you code
1. Read [CONTEXT.md](docs/05-ai-agents/CONTEXT.md), then [AGENT_RULES.md](docs/05-ai-agents/AGENT_RULES.md).
2. Read only the specs for your module: [LLD](docs/04-technical/LLD.md), [API](docs/04-technical/API_SPECIFICATION.md), [database](docs/03-architecture/DATABASE_DESIGN.md), [security](docs/04-technical/SECURITY.md), [AI agent](docs/05-ai-agents/AGENT_SPEC.md).
3. Inspect existing code and tests before editing. Where code and docs disagree, report it; do not silently pick one.

## Stack (proposed)
Next.js (App Router), React, TypeScript (strict), Tailwind CSS, shadcn/ui, Supabase (PostgreSQL, Auth, RLS), OpenAI structured outputs, Google Maps Platform, Zod, React Hook Form, Vitest, Playwright, Vercel.

## Conventions and architecture
- Modular monolith. Route handlers stay thin; business rules live in `src/services/`.
- Zod schemas in `src/types/` or `src/features/*` are the shared contract. Validate all untrusted input.
- Database: `snake_case`. TypeScript: `camelCase`; components `PascalCase`. API JSON: `snake_case`.
- No business logic in UI components.
- Do not invent features or change architecture without recording it in [DECISIONS.md](docs/05-ai-agents/DECISIONS.md).

## Security (non-negotiable)
- Never trust client-supplied role, ownership, price of stock or status.
- Authorize on the server **and** with RLS. Secret keys never reach the browser.
- Store only SHA-256 hashes of pickup tokens; consume them atomically.
- Rate-limit sensitive endpoints. Never log tokens, keys or raw personal data.

## Database
- Change schema only through migrations.
- Stock changes only inside database functions that run in one transaction.
- `available_quantity` can never be negative.

## AI
- AI only extracts and asks. It never publishes, reserves, authorizes, issues tokens or confirms handover.
- Never infer expiry, allergens or location. `unknown` allergens is not `confirmed_none`.
- Manual listing entry must work with AI switched off.

## Testing and docs
- Add tests with new behaviour, including concurrency and authorization cases.
- Do not call something complete unless its test was run and passed.
- In the same change, update affected docs and [TASKS.md](docs/05-ai-agents/TASKS.md).
