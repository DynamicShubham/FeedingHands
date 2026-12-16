# Database Design

**No migrations exist. Every table, index, function and policy here is PROPOSED.** The SQL is a starting point for `supabase/migrations`.

## ER diagram
```mermaid
erDiagram
  profiles ||--o| donor_profiles : has
  profiles ||--o| claimer_profiles : has
  profiles ||--o{ listings : creates
  profiles ||--o{ claims : makes
  profiles ||--o{ verifications : requests
  profiles ||--o{ reports : files
  profiles ||--o{ audit_logs : performs
  listings ||--o{ claims : receives
  claims ||--o{ pickup_tokens : has
  claims ||--o{ claim_confirmations : records
```

## Tables
All `id` are `uuid default gen_random_uuid()`; timestamps are `timestamptz`; `created_at` and `updated_at` default `now()`.

| Table | Columns (beyond id/timestamps) |
|---|---|
| `profiles` | `id` = `auth.users.id`; `name text`, `role text` (donor, claimer, admin), `verification_status text` (unverified, contact_verified, organisation_reviewed, trusted_history), `timezone text`. Email stays in `auth.users` |
| `donor_profiles` | `user_id` PK/FK, `organisation_name`, `contact_phone`, `verification_metadata jsonb` |
| `claimer_profiles` | `user_id` PK/FK, `organisation_name`, `claimer_type`, `verification_metadata jsonb` |
| `listings` | `donor_id` FK, `food_name`, `unit`, `total_quantity int`, `available_quantity int`, `food_type`, `allergens text[]`, `allergen_status`, `pickup_address`, `latitude`, `longitude`, `location_confirmed_at`, `collection_deadline`, `food_expiry`, `status` |
| `claims` | `listing_id` FK, `claimer_id` FK, `quantity int`, `status` |
| `pickup_tokens` | `claim_id` FK, `token_hash bytea`, `expires_at`, `used_at`, `revoked_at` |
| `claim_confirmations` | `claim_id` FK, `actor_id` FK, `confirmation_type` (handover, receipt), `confirmed_at` |
| `verifications` | `user_id`, `verification_type`, `status` (pending, approved, rejected), `note`, `reviewed_by`, `reviewed_at` |
| `reports` | `reporter_id`, `listing_id?`, `claim_id?`, `reason`, `status` (open, resolved, dismissed), `resolved_by` |
| `audit_logs` | `actor_id?`, `action`, `entity_type`, `entity_id`, `metadata jsonb` |
| `idempotency_keys` | `user_id`, `key`, `request_hash`, `claim_id`; PK (`user_id`,`key`) |

`reports`, `idempotency_keys`, `unit`, `location_confirmed_at` and `revoked_at` are additions to the blueprint.

## Core schema (SQL)
```sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null check (role in ('donor','claimer','admin')),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','contact_verified','organisation_reviewed','trusted_history')),
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now()
);

create table listings (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references profiles(id),
  food_name text not null,
  unit text not null,
  total_quantity int not null check (total_quantity > 0),
  available_quantity int not null check (available_quantity >= 0),
  food_type text not null default 'unknown'
    check (food_type in ('vegetarian','non_vegetarian','vegan','unknown')),
  allergens text[] not null default '{}',
  allergen_status text not null default 'unknown'
    check (allergen_status in ('known','confirmed_none','unknown')),
  pickup_address text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  location_confirmed_at timestamptz,
  collection_deadline timestamptz,
  food_expiry timestamptz,
  status text not null default 'draft'
    check (status in ('draft','pending_confirmation','active','full','expired','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (available_quantity <= total_quantity),
  check (collection_deadline <= food_expiry),
  check (allergen_status <> 'confirmed_none' or cardinality(allergens) = 0),
  check (allergen_status <> 'known' or cardinality(allergens) > 0),
  check (status not in ('active','full') or (
    location_confirmed_at is not null and latitude is not null and longitude is not null
    and pickup_address is not null and collection_deadline is not null and food_expiry is not null))
);

create table claims (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id),
  claimer_id uuid not null references profiles(id),
  quantity int not null check (quantity > 0),
  status text not null default 'reserved'
    check (status in ('reserved','pickup_pending','collected','cancelled','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table pickup_tokens (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references claims(id) on delete cascade,
  token_hash bytea not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table claim_confirmations (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references claims(id),
  actor_id uuid not null references profiles(id),
  confirmation_type text not null check (confirmation_type in ('handover','receipt')),
  confirmed_at timestamptz not null default now(),
  unique (claim_id, confirmation_type)
);

create index on listings (status, collection_deadline);
create index on listings (donor_id);
create index on claims (listing_id);
create index on claims (claimer_id);
create unique index one_live_token on pickup_tokens (claim_id)
  where used_at is null and revoked_at is null;
```

## Functions
| Function (proposed) | Effect |
|---|---|
| `publish_listing(listing_id)` | Checks owner, verification, BR-01, future cutoffs; sets `active` |
| `reserve_portions(listing_id, quantity)` | Atomic decrement and claim insert |
| `cancel_claim(claim_id)` / `cancel_listing(listing_id)` | State change, stock, token revocation |
| `issue_pickup_token(claim_id, hash, expires_at)` | Revoke old, insert new |
| `verify_pickup(claim_id, hash)` | Consume token, set `pickup_pending` |
| `confirm_claim(claim_id)` | Type derived from caller; completes when both exist |
| `expire_due()` | Scheduled (for example `pg_cron`) expiry |

```sql
create function reserve_portions(p_listing uuid, p_qty int)
returns claims language plpgsql security definer set search_path = '' as $$
declare v_claim public.claims;
begin
  if p_qty is null or p_qty <= 0 then raise exception 'INVALID_QUANTITY'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()
                 and role = 'claimer' and verification_status <> 'unverified') then
    raise exception 'FORBIDDEN';
  end if;

  update public.listings
     set available_quantity = available_quantity - p_qty,
         status = case when available_quantity - p_qty = 0 then 'full' else status end,
         updated_at = now()
   where id = p_listing and status = 'active'
     and collection_deadline > now() and food_expiry > now()
     and available_quantity >= p_qty;
  if not found then raise exception 'UNAVAILABLE'; end if;

  insert into public.claims (listing_id, claimer_id, quantity)
  values (p_listing, auth.uid(), p_qty) returning * into v_claim;
  return v_claim;
end $$;
revoke execute on function reserve_portions(uuid,int) from public, anon;
grant execute on function reserve_portions(uuid,int) to authenticated;
```
An exception rolls back the whole call. Idempotency-key handling and the audit insert still need adding inside this transaction.

The blueprint's SQL filtered on `expires_at`, which its schema does not define; this uses `collection_deadline` and `food_expiry`.

## RLS and data ownership
Enable RLS on every table. No direct client `insert/update/delete` on claims, tokens, confirmations or audit logs; writes go through functions.

| Table | Read | Write |
|---|---|---|
| profiles and role profiles | Self; admin | Self, contact fields only (column grants). Role and status never |
| listings | Owner; admin; claim holder; others via `public_listings` view without exact address/pin | Owner while editable; status via functions |
| claims | Claimer; listing donor; admin | Functions |
| pickup_tokens | None | Functions |
| claim_confirmations | Claim participants; admin | Functions |
| verifications | Self; admin | Self inserts `pending`; admin decides |
| reports | Reporter; admin | Reporter inserts; admin resolves |
| audit_logs | Admin | Append-only via server/functions |
| idempotency_keys | None | Functions |

Policies and the `public_listings` view still need writing and testing. A view bypasses RLS unless configured otherwise, so it must expose only safe columns and active rows. Profile creation uses a trigger that accepts only `donor` or `claimer`.

## Migrations
Versioned SQL in `supabase/migrations`; never edit applied files; test with `supabase db reset`.

## Retention and privacy
Periods are **TBD**. Proposed: delete dead tokens after 7 days; keep claims and audit logs 12 months; anonymise profiles on deletion while keeping transaction rows. No identity documents stored in the MVP.
