# Feeding Hand — Implementation & Roadmap Checklist

## Completed (Code & Migrations Ready)
- [x] Project inspection & documentation alignment (`docs/feeding-hand/`)
- [x] Next.js 15 App Router + TypeScript + Tailwind CSS v4 + Supabase SSR + `html5-qrcode` + `qrcode` + `zod`
- [x] Supabase SQL migrations authored:
  - [x] `supabase/migrations/001_initial_schema.sql` (applied to hosted project `jnqteloplptcukakpaqz` — 11 tables, FK indexes, RLS policies)
  - [x] `supabase/migrations/002_functions_and_triggers.sql` (signup/verification triggers, `expire_due`, `get_public_listings`, `publish_listing`, `reserve_portions`, `cancel_claim`, `cancel_listing`, `issue_pickup_token`, `verify_pickup`, `confirm_claim`, `get_platform_impact`)
  - [x] `supabase/tests/rls_and_concurrency.sql` (`pgTAP` test suite)
- [x] Security controls: `Idempotency-Key` on reservations, `Origin` CSRF guard (`src/lib/security.ts`), sliding-window rate limiting (`429`), SHA-256 single-use pickup tokens, role/ownership enforcement
- [x] AI & Maps integration layers ready for keys (`XAI_API_KEY` Grok or `OPENAI_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`) with honest manual fallbacks
- [x] All UI pages built: `/`, `/login`, `/signup`, `/donor`, `/donor/create`, `/donor/verify`, `/claimer`, `/claimer/listings/[id]`, `/claimer/claims`, `/history`, `/profile`, `/admin`, `/impact`
- [x] Vitest suite (`src/tests/journey.test.ts`) + TypeScript + Production build

## Remaining Manual / External Steps (When You Add Keys & Deploy)
- [ ] Run `supabase/migrations/002_functions_and_triggers.sql` in your Supabase SQL Editor (`https://supabase.com/dashboard/project/jnqteloplptcukakpaqz/sql/new`) so triggers and RPCs are live on `jnqteloplptcukakpaqz`
- [ ] Paste `XAI_API_KEY` (or `OPENAI_API_KEY`) and Google Maps keys into `.env.local` when ready
- [ ] Switch `src/services/*` CRUD queries from `src/lib/store.ts` to `supabase.rpc(...)` once `002_functions_and_triggers.sql` is applied and you are ready to retire Demo Mode
- [ ] Deploy to Vercel with production env vars & custom SMTP in Supabase Auth
