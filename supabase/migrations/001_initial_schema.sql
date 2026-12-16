-- Migration 001: Feeding Hand core schema, constraints, indexes, and RLS policies
create schema if not exists private;

-- 1. Profiles & Role Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  role text not null check (role in ('donor', 'claimer', 'admin')),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'contact_verified', 'organisation_reviewed', 'trusted_history')),
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.donor_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  organisation_name text not null default '',
  contact_phone text not null default '',
  verification_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.claimer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  organisation_name text not null default '',
  claimer_type text not null default 'individual'
    check (claimer_type in ('individual', 'student', 'ngo', 'community')),
  contact_phone text not null default '',
  verification_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Listings
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  food_name text not null check (char_length(trim(food_name)) between 2 and 120),
  unit text not null check (char_length(trim(unit)) between 1 and 30),
  total_quantity int not null check (total_quantity > 0 and total_quantity <= 10000),
  available_quantity int not null check (available_quantity >= 0),
  food_type text not null default 'unknown'
    check (food_type in ('vegetarian', 'non_vegetarian', 'vegan', 'unknown')),
  allergens text[] not null default '{}',
  allergen_status text not null default 'unknown'
    check (allergen_status in ('known', 'confirmed_none', 'unknown')),
  pickup_address text not null check (char_length(trim(pickup_address)) between 3 and 300),
  area_label text not null default '',
  latitude double precision check (latitude is null or (latitude between -90 and 90)),
  longitude double precision check (longitude is null or (longitude between -180 and 180)),
  location_verification_mode text
    check (location_verification_mode is null or location_verification_mode in ('geocoded', 'manual_text_confirmed')),
  location_confirmed_at timestamptz,
  collection_deadline timestamptz not null,
  food_expiry timestamptz,
  notes text,
  donor_confirmed_at timestamptz,
  status text not null default 'pending_confirmation'
    check (status in ('draft', 'pending_confirmation', 'active', 'full', 'expired', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listings_avail_le_total check (available_quantity <= total_quantity),
  constraint listings_deadline_le_expiry check (food_expiry is null or collection_deadline <= food_expiry),
  constraint listings_allergen_none_empty check (allergen_status <> 'confirmed_none' or cardinality(allergens) = 0),
  constraint listings_allergen_known_nonempty check (allergen_status <> 'known' or cardinality(allergens) > 0),
  constraint listings_publish_requires_confirmations check (
    status not in ('active', 'full') or (
      donor_confirmed_at is not null and
      location_confirmed_at is not null and
      char_length(trim(pickup_address)) >= 3
    )
  )
);

-- 3. Claims, Pickup Tokens & Confirmations
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  claimer_id uuid not null references public.profiles(id) on delete cascade,
  quantity int not null check (quantity > 0 and quantity <= 500),
  status text not null default 'reserved'
    check (status in ('reserved', 'pickup_pending', 'collected', 'cancelled', 'expired')),
  handover_confirmed_at timestamptz,
  receipt_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pickup_tokens (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.claim_confirmations (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  confirmation_type text not null check (confirmation_type in ('handover', 'receipt')),
  confirmed_at timestamptz not null default now(),
  unique (claim_id, confirmation_type)
);

-- 4. Verifications, Reports, Audit Logs, Idempotency Keys
create table if not exists public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  verification_type text not null default 'organisation',
  details jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  claim_id uuid references public.claims(id) on delete set null,
  reason text not null check (char_length(trim(reason)) between 5 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolution_note text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.idempotency_keys (
  user_id uuid not null references public.profiles(id) on delete cascade,
  key text not null,
  request_hash text not null,
  claim_id uuid references public.claims(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- 5. Indexes (all FKs + query filters)
create index if not exists listings_status_deadline_idx on public.listings (status, collection_deadline);
create index if not exists listings_donor_id_idx on public.listings (donor_id);
create index if not exists claims_listing_id_idx on public.claims (listing_id);
create index if not exists claims_claimer_id_idx on public.claims (claimer_id);
create unique index if not exists pickup_tokens_one_live_idx
  on public.pickup_tokens (claim_id)
  where used_at is null and revoked_at is null;
create index if not exists claim_confirmations_actor_id_idx on public.claim_confirmations (actor_id);
create index if not exists verifications_user_id_idx on public.verifications (user_id);
create index if not exists verifications_status_idx on public.verifications (status);
create index if not exists verifications_reviewed_by_idx on public.verifications (reviewed_by);
create index if not exists reports_reporter_id_idx on public.reports (reporter_id);
create index if not exists reports_listing_id_idx on public.reports (listing_id);
create index if not exists reports_claim_id_idx on public.reports (claim_id);
create index if not exists reports_resolved_by_idx on public.reports (resolved_by);
create index if not exists reports_status_idx on public.reports (status);
create index if not exists audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists idempotency_keys_claim_id_idx on public.idempotency_keys (claim_id);

-- 6. Private helper functions for RLS (non-exposed schema)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function private.is_claim_holder_for_listing(p_listing uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.claims
    where listing_id = p_listing
      and claimer_id = (select auth.uid())
      and status in ('reserved', 'pickup_pending', 'collected')
  );
$$;

-- 7. Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.donor_profiles enable row level security;
alter table public.claimer_profiles enable row level security;
alter table public.listings enable row level security;
alter table public.claims enable row level security;
alter table public.pickup_tokens enable row level security;
alter table public.claim_confirmations enable row level security;
alter table public.verifications enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;
alter table public.idempotency_keys enable row level security;

-- 8. RLS Policies
-- profiles
create policy "profiles_select_self_or_admin" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or private.is_admin());

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
    and verification_status = (select p.verification_status from public.profiles p where p.id = (select auth.uid()))
  );

-- donor_profiles
create policy "donor_profiles_select" on public.donor_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id or private.is_admin());

create policy "donor_profiles_upsert_self" on public.donor_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "donor_profiles_update_self" on public.donor_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- claimer_profiles
create policy "claimer_profiles_select" on public.claimer_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id or private.is_admin());

create policy "claimer_profiles_upsert_self" on public.claimer_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "claimer_profiles_update_self" on public.claimer_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- listings (exact address visible only to donor, admin, or active/completed claim holder)
create policy "listings_select_authorized" on public.listings
  for select to authenticated
  using (
    donor_id = (select auth.uid())
    or private.is_admin()
    or private.is_claim_holder_for_listing(id)
  );

create policy "listings_insert_donor" on public.listings
  for insert to authenticated
  with check (
    donor_id = (select auth.uid())
    and status in ('draft', 'pending_confirmation')
    and available_quantity = total_quantity
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'donor'
        and p.verification_status <> 'unverified'
    )
  );

create policy "listings_update_donor" on public.listings
  for update to authenticated
  using (donor_id = (select auth.uid()) and status in ('draft', 'pending_confirmation', 'active'))
  with check (donor_id = (select auth.uid()));

-- claims (read by claimer, listing donor, or admin; writes via RPC functions)
create policy "claims_select_participants" on public.claims
  for select to authenticated
  using (
    claimer_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.donor_id = (select auth.uid())
    )
  );

-- pickup_tokens (no direct client reads/writes; RPC only)
create policy "pickup_tokens_deny_all" on public.pickup_tokens
  for select to authenticated
  using (false);

-- claim_confirmations
create policy "claim_confirmations_select_participants" on public.claim_confirmations
  for select to authenticated
  using (
    actor_id = (select auth.uid())
    or private.is_admin()
    or exists (
      select 1 from public.claims c
      join public.listings l on l.id = c.listing_id
      where c.id = claim_id
        and (c.claimer_id = (select auth.uid()) or l.donor_id = (select auth.uid()))
    )
  );

-- verifications
create policy "verifications_select_self_or_admin" on public.verifications
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy "verifications_insert_self" on public.verifications
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

create policy "verifications_admin_update" on public.verifications
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- reports
create policy "reports_select_reporter_or_admin" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or private.is_admin());

create policy "reports_insert_self" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

create policy "reports_admin_update" on public.reports
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- audit_logs
create policy "audit_logs_admin_select" on public.audit_logs
  for select to authenticated
  using (private.is_admin());

-- idempotency_keys (RPC only)
create policy "idempotency_keys_deny_all" on public.idempotency_keys
  for select to authenticated
  using (false);
