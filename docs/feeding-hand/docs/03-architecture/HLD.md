# High-Level Design (Proposed)

A modular monolith: one Next.js app, Supabase for data and auth, external AI and maps. Rationale: [ADR-001](ADR/ADR-001-initial-architecture.md).

## System boundaries
Inside: web UI, API route handlers, domain services, database. Outside: OpenAI, Google Maps, email delivery (via Supabase Auth), user devices and cameras. Food itself and its safety are outside the system's control.

## Overall architecture
```mermaid
flowchart TB
  U[Donor, Claimer, Admin browsers] --> APP[Next.js on Vercel]
  U --> MAPSJS[Maps JavaScript and Places]
  APP --> AUTH[Supabase Auth]
  APP --> DB[(Supabase PostgreSQL with RLS)]
  APP --> AI[OpenAI API]
  APP --> GEO[Google Geocoding]
  AUTH --> DB
```

## Components
```mermaid
flowchart LR
  subgraph Frontend
    DUI[Donor UI]
    CUI[Claimer UI]
    AUI[Admin UI]
  end
  subgraph Backend
    G[Auth and role guard]
    AIS[AI extraction]
    LOC[Location]
    LS[Listing]
    CS[Claim]
    QR[Pickup token]
    ADM[Admin]
    AN[Analytics]
  end
  DUI --> G
  CUI --> G
  AUI --> G
  G --> AIS
  G --> LOC
  G --> LS
  G --> CS
  G --> QR
  G --> ADM
  G --> AN
  LS --> DB[(PostgreSQL)]
  CS --> DB
  QR --> DB
  ADM --> DB
  AN --> DB
  LOC --> DB
```

| Component | Responsibility |
|---|---|
| Frontend | Role-specific screens; no business authority |
| Authentication / authorization | Supabase sessions; server role and ownership checks; RLS |
| AI extraction | Text to validated draft fields; stores nothing itself |
| Location | Geocode; record donor-confirmed pin |
| Listing | Create, update, publish, expire, cancel |
| Claim | Atomic reservation, confirmations, state changes |
| QR | Issue, verify, consume tokens |
| Admin | Verification, reports, audit reading |
| Analytics | Counts from persisted records |

Realtime feed updates are optional (P2); refetch on focus is enough for the MVP.

## Deployment
```mermaid
flowchart LR
  B[Browser] -->|HTTPS| V[Vercel: Next.js UI and route handlers]
  V -->|TLS| S[Supabase: Auth, Postgres, scheduled jobs]
  V -->|TLS| O[OpenAI]
  V -->|TLS| GS[Google Geocoding]
  B -->|HTTPS, restricted key| GB[Google Maps JS]
  GH[Git repository] --> V
```

## Data flow
Untrusted text → extraction (server) → draft in browser → donor-confirmed payload → validated and stored → pin confirmed → published → read by claimers through RLS-limited views → reservation function → token → verification → confirmations → metrics.

Details: [System architecture](SYSTEM_ARCHITECTURE.md), [LLD](../04-technical/LLD.md).
