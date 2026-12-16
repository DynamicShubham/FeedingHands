# Environment and Setup

Planned; not yet run. Variables are listed in [`.env.example`](../../.env.example).

## Runtime
Node.js 20.9 or later (minimum for Next.js 16; use a currently supported LTS), npm, Docker and Supabase CLI for local database.

## Packages
```bash
npm install @supabase/supabase-js @supabase/ssr openai zod react-hook-form @hookform/resolvers qrcode html5-qrcode lucide-react date-fns
npm install -D vitest @playwright/test @types/qrcode
```

## Variables
| Variable | Exposure | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Client access under RLS |
| `SUPABASE_SECRET_KEY` | Secret | Privileged server tasks |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Server | Extraction |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Public | Map |
| `GOOGLE_MAPS_SERVER_API_KEY` | Secret | Geocoding |
| `NEXT_PUBLIC_APP_URL` | Public | Redirects, origin check |
| `APP_DEFAULT_TIMEZONE`, `PICKUP_TOKEN_TTL_MINUTES` | Server | Time and token |

## Setup
1. **Local:** `npm install`, copy `.env.example` to `.env.local`, `supabase start`, `supabase db reset`, `npm run dev`.
2. **Supabase (hosted):** create project, `supabase link`, `supabase db push`, set site and redirect URLs, create publishable and secret keys, verify RLS.
3. **OpenAI:** create a project key, set a budget, choose a model supporting structured outputs.
4. **Google:** enable Maps JavaScript, Places (New) and Geocoding; create two restricted keys.

## Commands
| Task | Command (scripts to be defined) |
|---|---|
| Dev / build / start | `npm run dev` / `npm run build` / `npm start` |
| Unit and integration | `npm test` |
| End to end | `npm run test:e2e` |
| Database | `supabase test db` |
| Lint and types | `npm run lint`, `npx tsc --noEmit` |

## Deployment
Import the repository into Vercel, set variables per environment, push migrations, set auth redirect URLs and Maps referrers to the deployed domain, seed labelled demo data, test camera scanning over HTTPS on the demo device.
