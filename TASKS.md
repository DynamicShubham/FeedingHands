# Feeding Hand — Implementation & Roadmap Checklist

## Completed (Hackathon MVP Prototype)
- [x] Project inspection & documentation alignment (`docs/feeding-hand/`)
- [x] Next.js 15 App Router + TypeScript + Tailwind CSS v4 scaffold (`package.json`, `.env.example`, `vitest.config.ts`)
- [x] Domain schemas (`src/features/donation/schema.ts`) and atomic server store (`src/lib/store.ts`)
- [x] Demo Mode role switcher (`src/app/api/demo/session/route.ts`)
- [x] Donor workflow: create donation, AI/manual fallback, editable review, explicit confirmation, location confirmation, publish, cancel
- [x] Claimer workflow: feed with filters, listing detail, atomic portion reservation, cancellation
- [x] QR pickup workflow: SHA-256 single-use token issuance & verification, dual handover + receipt confirmation
- [x] Live impact dashboard (`/impact`) and Vitest + live HTTP verification (`src/tests/journey.test.ts`)

---

## Remaining TODO List (Production Readiness)

### Phase 1 — Environment & External API Keys
- [x] **TODO-1**: Create Supabase project (`feeding-hand`, `ap-south-1`) and configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` in `.env.local`
- [ ] **TODO-2**: Paste your `XAI_API_KEY` (and optional `XAI_MODEL`, default `grok-3-mini`) in `.env.local`
- [ ] **TODO-3**: Enable Google Maps Places (New), Maps JS, and Geocoding APIs; configure restricted `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`, and `GOOGLE_MAPS_SERVER_API_KEY`

### Phase 2 — Supabase Database, RLS & Transactional Functions
- [ ] **TODO-4**: Create `supabase/migrations/001_initial_schema.sql` (`profiles`, `donor_profiles`, `claimer_profiles`, `listings`, `claims`, `pickup_tokens`, `claim_confirmations`, `verifications`, `reports`, `audit_logs`, `idempotency_keys`)
- [ ] **TODO-5**: Add Postgres `plpgsql` RPC functions (`publish_listing`, `reserve_portions`, `cancel_claim`, `cancel_listing`, `issue_pickup_token`, `verify_pickup`, `confirm_claim`, `expire_due`)
- [ ] **TODO-6**: Enable RLS on every table, add `public_listings` view, and add `pg_cron` job for `expire_due`
- [ ] **TODO-7**: Replace `src/lib/store.ts` calls in `src/services/*` with Supabase server queries & RPC calls

### Phase 3 — Real Auth, Profiles & Security Hardening
- [ ] **TODO-8**: Install `@supabase/supabase-js` and `@supabase/ssr`; build `src/lib/supabase/{client,server,admin}.ts` and `src/proxy.ts`
- [ ] **TODO-9**: Build `/login` and `/signup` pages (Donor / Claimer role choice at signup, email verification gate `contact_verified`) and remove/restrict Demo Mode in production
- [ ] **TODO-10**: Implement `GET/PATCH /api/profile` and `/profile` UI (editable contact fields, read-only role & verification level)
- [ ] **TODO-11**: Add `Idempotency-Key` enforcement on `POST /api/claims`, `Origin` header CSRF checks on mutations, and rate limiting (`429`)

### Phase 4 — Maps Pin UI, Cross-Browser QR, Editing & Admin
- [ ] **TODO-12**: Add interactive Google Maps draggable pin & Places (New) autocomplete on `/donor/create` and radius/distance filter on `/claimer`
- [ ] **TODO-13**: Add `html5-qrcode` camera scanner on `/donor/verify` for cross-browser QR scanning alongside the manual paste fallback
- [ ] **TODO-14**: Implement `PATCH /api/listings/:id` (edit listing without dropping below claimed stock; reset pin on address change)
- [ ] **TODO-15**: Build Verification, Reports & Admin moderation (`POST /api/verifications`, `POST /api/reports`, `/admin` UI, `GET/PATCH /api/admin/*`)
- [ ] **TODO-16**: Add cursor pagination (`?limit=20&cursor=...`) on `GET /api/listings` and `GET /api/claims`

### Phase 5 — Testing & Deployment
- [ ] **TODO-17**: Write `supabase/tests/` (`pgTAP`) for RLS & constraints plus multi-connection concurrency tests for `reserve_portions`
- [ ] **TODO-18**: Add Playwright E2E + 360px responsive + accessibility tests (`npm run test:e2e`)
- [ ] **TODO-19**: Configure custom SMTP in Supabase Auth and deploy to Vercel + hosted Supabase
