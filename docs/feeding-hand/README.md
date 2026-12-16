# Feeding Hand

AI-powered surplus-food rescue: donors describe leftover food in plain language, confirm the details and pickup pin, and claimers reserve portions and collect them with a QR-verified handover.

> **Project status: documentation only.** No application code exists yet. Commands and structure below are the planned setup and have not been run.

## Problem
Good food is wasted because nearby people do not know it exists, where it is, or how much is left.

## Solution and main features (planned)
- Plain-text donation entry with AI extraction, clarification questions and a manual fallback
- Donor-confirmed details and map pin before anything is published
- Atomic portion reservation that cannot oversell
- Claim-specific, short-lived, single-use QR pickup credential
- Donor handover and claimer receipt confirmation
- Dashboards, admin verification, reports and audit log

## Roles
| Role | Can do |
|---|---|
| Donor | Manage own listings, verify pickups, confirm handover |
| Claimer | Browse, reserve, show QR, confirm receipt |
| Admin | Review verification and reports, monitor, read audit log |

## Stack
Detected: **none** (no code). Proposed: Next.js, React, TypeScript, Tailwind, shadcn/ui, Supabase, OpenAI, Google Maps, Zod, React Hook Form, `qrcode`, `html5-qrcode`, Vitest, Playwright, Vercel.

## Architecture
One Next.js app (UI and API) over Supabase PostgreSQL, calling OpenAI and Google Maps from the server. See [HLD](docs/03-architecture/HLD.md).

## Getting started (planned)
```bash
# Requires Node.js 20.9+ and the Supabase CLI (local database needs Docker)
git clone <TBD repository URL> feeding-hand && cd feeding-hand
npm install
cp .env.example .env.local     # fill in values
supabase start
supabase db reset              # applies supabase/migrations
npm run dev
```
Testing (scripts to be defined in `package.json`): `npm test`, `npm run test:e2e`, `supabase test db`.
Deployment: Vercel plus a hosted Supabase project. Full steps: [ENVIRONMENT](docs/04-technical/ENVIRONMENT.md).

To bootstrap an empty repository: `npx create-next-app@latest feeding-hand --typescript --tailwind --app --src-dir`.

## Planned layout
```text
feeding-hand/
  AGENTS.md  README.md  .env.example  docs/
  src/{app,components,features,lib,services,types,tests}/
  supabase/{migrations,tests}/
```

## Documentation
| Area | Documents |
|---|---|
| Product | [PRD](docs/01-product/PRD.md), [Personas](docs/01-product/USER_PERSONAS.md), [User flows](docs/01-product/USER_FLOWS.md) |
| Design | [Design system](docs/02-design/DESIGN_SYSTEM.md), [UI/UX](docs/02-design/UI_UX_GUIDELINES.md), [Wireframes](docs/02-design/WIREFRAMES.md) |
| Architecture | [HLD](docs/03-architecture/HLD.md), [System](docs/03-architecture/SYSTEM_ARCHITECTURE.md), [Database](docs/03-architecture/DATABASE_DESIGN.md), [ADRs](docs/03-architecture/ADR/README.md) |
| Technical | [LLD](docs/04-technical/LLD.md), [API](docs/04-technical/API_SPECIFICATION.md), [Security](docs/04-technical/SECURITY.md), [Integrations](docs/04-technical/INTEGRATIONS.md), [Environment](docs/04-technical/ENVIRONMENT.md) |
| AI agents | [Context](docs/05-ai-agents/CONTEXT.md), [Agent spec](docs/05-ai-agents/AGENT_SPEC.md), [Rules](docs/05-ai-agents/AGENT_RULES.md), [Decisions](docs/05-ai-agents/DECISIONS.md), [Tasks](docs/05-ai-agents/TASKS.md) |
| Testing | [Plan](docs/06-testing/TEST_PLAN.md), [Cases](docs/06-testing/TEST_CASES.md), [Demo](docs/06-testing/DEMO_SCENARIOS.md) |
| Audit | [Documentation audit](docs/DOCUMENTATION_AUDIT.md) |
