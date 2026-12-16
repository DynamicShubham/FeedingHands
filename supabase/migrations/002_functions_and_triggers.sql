-- Migration 002: Auth triggers, transactional RPC functions, and public feed RPC

-- 1. Signup & email verification sync triggers
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_name text;
  v_org text;
  v_verif text;
begin
  v_role := case
    when new.raw_user_meta_data ->> 'role' = 'donor' then 'donor'
    else 'claimer'
  end;
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(coalesce(new.email, 'User'), '@', 1));
  v_org := coalesce(trim(new.raw_user_meta_data ->> 'organisation_name'), '');
  v_verif := case when new.email_confirmed_at is not null then 'contact_verified' else 'unverified' end;

  insert into public.profiles (id, name, role, verification_status)
  values (new.id, v_name, v_role, v_verif)
  on conflict (id) do nothing;

  if v_role = 'donor' then
    insert into public.donor_profiles (user_id, organisation_name)
    values (new.id, v_org)
    on conflict (user_id) do nothing;
  else
    insert into public.claimer_profiles (user_id, organisation_name)
    values (new.id, v_org)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.handle_user_email_confirmed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    update public.profiles
       set verification_status = case when verification_status = 'unverified' then 'contact_verified' else verification_status end,
           updated_at = now()
     where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function private.handle_user_email_confirmed();

-- 2. Expire due listings and open reserved claims
create or replace function public.expire_due()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int := 0;
begin
  with expired_listings as (
    update public.listings
       set status = 'expired',
           updated_at = now()
     where status in ('pending_confirmation', 'active', 'full')
       and (collection_deadline <= now() or (food_expiry is not null and food_expiry <= now()))
    returning id
  ),
  expired_claims as (
    update public.claims c
       set status = 'expired',
           updated_at = now()
      from expired_listings el
     where c.listing_id = el.id
       and c.status = 'reserved'
    returning c.id
  )
  update public.pickup_tokens pt
     set revoked_at = now()
    from expired_claims ec
   where pt.claim_id = ec.id
     and pt.used_at is null
     and pt.revoked_at is null;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- 3. Public feed query (D-010: hides exact pickup_address & exact coords before reservation)
create or replace function public.get_public_listings(
  p_food_type text default null,
  p_exclude_allergen text default null,
  p_exclude_unknown_allergens boolean default false,
  p_query text default null,
  p_only_available boolean default true,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  donor_id uuid,
  donor_name text,
  donor_organisation text,
  donor_verification_status text,
  food_name text,
  unit text,
  total_quantity int,
  available_quantity int,
  food_type text,
  allergens text[],
  allergen_status text,
  area_label text,
  location_verification_mode text,
  collection_deadline timestamptz,
  food_expiry timestamptz,
  notes text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.expire_due();

  return query
  select
    l.id,
    l.donor_id,
    p.name as donor_name,
    coalesce(nullif(dp.organisation_name, ''), p.name) as donor_organisation,
    p.verification_status as donor_verification_status,
    l.food_name,
    l.unit,
    l.total_quantity,
    l.available_quantity,
    l.food_type,
    l.allergens,
    l.allergen_status,
    l.area_label,
    l.location_verification_mode,
    l.collection_deadline,
    l.food_expiry,
    l.notes,
    l.status,
    l.created_at
  from public.listings l
  join public.profiles p on p.id = l.donor_id
  left join public.donor_profiles dp on dp.user_id = l.donor_id
  where (
    case when p_only_available then l.status = 'active' and l.available_quantity > 0
         else l.status in ('active', 'full')
    end
  )
    and l.collection_deadline > now()
    and (l.food_expiry is null or l.food_expiry > now())
    and (p_food_type is null or p_food_type = 'all' or l.food_type = p_food_type)
    and (not p_exclude_unknown_allergens or l.allergen_status <> 'unknown')
    and (
      p_exclude_allergen is null or trim(p_exclude_allergen) = '' or (
        l.allergen_status <> 'unknown'
        and not exists (
          select 1 from unnest(l.allergens) a
          where lower(a) like '%' || lower(trim(p_exclude_allergen)) || '%'
        )
      )
    )
    and (
      p_query is null or trim(p_query) = '' or
      l.food_name ilike '%' || trim(p_query) || '%' or
      l.area_label ilike '%' || trim(p_query) || '%' or
      p.name ilike '%' || trim(p_query) || '%'
    )
  order by l.collection_deadline asc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
end;
$$;

-- 4. Publish listing
create or replace function public.publish_listing(p_listing uuid)
returns public.listings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_listing public.listings;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if not exists (
    select 1 from public.profiles where id = v_uid and role = 'donor' and verification_status <> 'unverified'
  ) then
    raise exception 'FORBIDDEN';
  end if;

  select * into v_listing from public.listings where id = p_listing for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_listing.donor_id <> v_uid then raise exception 'FORBIDDEN'; end if;
  if v_listing.status = 'active' then return v_listing; end if;
  if v_listing.status not in ('draft', 'pending_confirmation') then raise exception 'INVALID_STATE'; end if;
  if v_listing.donor_confirmed_at is null or v_listing.location_confirmed_at is null then
    raise exception 'VALIDATION_ERROR';
  end if;
  if v_listing.collection_deadline <= now() or (v_listing.food_expiry is not null and v_listing.food_expiry <= now()) then
    raise exception 'VALIDATION_ERROR';
  end if;

  update public.listings
     set status = 'active',
         updated_at = now()
   where id = p_listing
  returning * into v_listing;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'listing.published', 'listing', p_listing::text, jsonb_build_object('food_name', v_listing.food_name));

  return v_listing;
end;
$$;

-- 5. Atomic reservation with optional idempotency key
create or replace function public.reserve_portions(
  p_listing uuid,
  p_qty int,
  p_idempotency_key text default null,
  p_request_hash text default null
)
returns public.claims
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_claim public.claims;
  v_existing_idem public.idempotency_keys;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_qty is null or p_qty <= 0 or p_qty > 500 then raise exception 'INVALID_QUANTITY'; end if;

  if not exists (
    select 1 from public.profiles
    where id = v_uid and role = 'claimer' and verification_status <> 'unverified'
  ) then
    raise exception 'FORBIDDEN';
  end if;

  if p_idempotency_key is not null and trim(p_idempotency_key) <> '' then
    select * into v_existing_idem
    from public.idempotency_keys
    where user_id = v_uid and key = p_idempotency_key;

    if found then
      if v_existing_idem.request_hash <> coalesce(p_request_hash, '') then
        raise exception 'INVALID_STATE';
      end if;
      select * into v_claim from public.claims where id = v_existing_idem.claim_id;
      if found then return v_claim; end if;
    end if;
  end if;

  perform public.expire_due();

  update public.listings
     set available_quantity = available_quantity - p_qty,
         status = case when available_quantity - p_qty = 0 then 'full' else status end,
         updated_at = now()
   where id = p_listing
     and status = 'active'
     and collection_deadline > now()
     and (food_expiry is null or food_expiry > now())
     and available_quantity >= p_qty;

  if not found then
    if not exists (select 1 from public.listings where id = p_listing) then
      raise exception 'NOT_FOUND';
    end if;
    raise exception 'INSUFFICIENT_STOCK';
  end if;

  insert into public.claims (listing_id, claimer_id, quantity)
  values (p_listing, v_uid, p_qty)
  returning * into v_claim;

  if p_idempotency_key is not null and trim(p_idempotency_key) <> '' then
    insert into public.idempotency_keys (user_id, key, request_hash, claim_id)
    values (v_uid, p_idempotency_key, coalesce(p_request_hash, ''), v_claim.id)
    on conflict (user_id, key) do nothing;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'claim.reserved', 'claim', v_claim.id::text, jsonb_build_object('listing_id', p_listing, 'quantity', p_qty));

  return v_claim;
end;
$$;

-- 6. Cancel claim (restores stock once)
create or replace function public.cancel_claim(p_claim uuid)
returns public.claims
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_claim public.claims;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;

  select * into v_claim from public.claims where id = p_claim for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_claim.claimer_id <> v_uid then raise exception 'FORBIDDEN'; end if;
  if v_claim.status = 'cancelled' then return v_claim; end if;
  if v_claim.status <> 'reserved' then raise exception 'INVALID_STATE'; end if;

  update public.claims
     set status = 'cancelled',
         updated_at = now()
   where id = p_claim
  returning * into v_claim;

  update public.pickup_tokens
     set revoked_at = now()
   where claim_id = p_claim and used_at is null and revoked_at is null;

  update public.listings
     set available_quantity = least(total_quantity, available_quantity + v_claim.quantity),
         status = case
           when status = 'full' and collection_deadline > now() and (food_expiry is null or food_expiry > now())
           then 'active'
           else status
         end,
         updated_at = now()
   where id = v_claim.listing_id
     and status not in ('cancelled', 'expired');

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'claim.cancelled', 'claim', p_claim::text, jsonb_build_object('quantity', v_claim.quantity));

  return v_claim;
end;
$$;

-- 7. Cancel listing
create or replace function public.cancel_listing(p_listing uuid)
returns public.listings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_listing public.listings;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;

  select * into v_listing from public.listings where id = p_listing for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_listing.donor_id <> v_uid then raise exception 'FORBIDDEN'; end if;
  if v_listing.status = 'cancelled' then return v_listing; end if;

  update public.listings
     set status = 'cancelled',
         updated_at = now()
   where id = p_listing
  returning * into v_listing;

  with cancelled_claims as (
    update public.claims
       set status = 'cancelled',
           updated_at = now()
     where listing_id = p_listing
       and status in ('reserved', 'pickup_pending')
    returning id
  )
  update public.pickup_tokens pt
     set revoked_at = now()
    from cancelled_claims cc
   where pt.claim_id = cc.id
     and pt.used_at is null
     and pt.revoked_at is null;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'listing.cancelled', 'listing', p_listing::text, '{}'::jsonb);

  return v_listing;
end;
$$;

-- 8. Issue single-use pickup token (stores hash only)
create or replace function public.issue_pickup_token(
  p_claim uuid,
  p_token_hash text,
  p_expires_at timestamptz
)
returns public.pickup_tokens
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_claim public.claims;
  v_listing public.listings;
  v_token public.pickup_tokens;
  v_effective_exp timestamptz;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;

  select * into v_claim from public.claims where id = p_claim for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_claim.claimer_id <> v_uid then raise exception 'FORBIDDEN'; end if;
  if v_claim.status <> 'reserved' then raise exception 'INVALID_STATE'; end if;

  select * into v_listing from public.listings where id = v_claim.listing_id;
  if not found or v_listing.status not in ('active', 'full') or v_listing.collection_deadline <= now() then
    raise exception 'INVALID_STATE';
  end if;

  v_effective_exp := least(p_expires_at, v_listing.collection_deadline);

  update public.pickup_tokens
     set revoked_at = now()
   where claim_id = p_claim and used_at is null and revoked_at is null;

  insert into public.pickup_tokens (claim_id, token_hash, expires_at)
  values (p_claim, p_token_hash, v_effective_exp)
  returning * into v_token;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'pickup_token.issued', 'pickup_token', v_token.id::text, jsonb_build_object('claim_id', p_claim));

  return v_token;
end;
$$;

-- 9. Verify pickup token atomically
create or replace function public.verify_pickup(
  p_claim uuid,
  p_token_hash text
)
returns public.claims
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_claim public.claims;
  v_listing public.listings;
  v_token public.pickup_tokens;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;

  select * into v_claim from public.claims where id = p_claim for update;
  if not found then raise exception 'TOKEN_INVALID'; end if;

  select * into v_listing from public.listings where id = v_claim.listing_id;
  if not found then raise exception 'TOKEN_INVALID'; end if;
  if v_listing.donor_id <> v_uid then raise exception 'FORBIDDEN'; end if;

  select * into v_token
  from public.pickup_tokens
  where claim_id = p_claim and token_hash = p_token_hash
  for update;

  if not found then raise exception 'TOKEN_INVALID'; end if;
  if v_token.used_at is not null then raise exception 'TOKEN_USED'; end if;
  if v_token.revoked_at is not null then raise exception 'TOKEN_INVALID'; end if;
  if v_token.expires_at <= now() then raise exception 'TOKEN_EXPIRED'; end if;
  if v_claim.status <> 'reserved' then raise exception 'TOKEN_USED'; end if;
  if v_listing.status not in ('active', 'full') then raise exception 'INVALID_STATE'; end if;

  update public.pickup_tokens
     set used_at = now()
   where id = v_token.id and used_at is null;

  update public.claims
     set status = 'pickup_pending',
         updated_at = now()
   where id = p_claim
  returning * into v_claim;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'pickup_token.verified', 'claim', p_claim::text, jsonb_build_object('quantity', v_claim.quantity));

  return v_claim;
end;
$$;

-- 10. Dual confirmation (donor handover + claimer receipt -> collected)
create or replace function public.confirm_claim(p_claim uuid)
returns public.claims
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_claim public.claims;
  v_listing public.listings;
  v_type text;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;

  select * into v_claim from public.claims where id = p_claim for update;
  if not found then raise exception 'NOT_FOUND'; end if;

  select * into v_listing from public.listings where id = v_claim.listing_id;
  if not found then raise exception 'NOT_FOUND'; end if;

  if v_listing.donor_id = v_uid then
    v_type := 'handover';
  elsif v_claim.claimer_id = v_uid then
    v_type := 'receipt';
  else
    raise exception 'FORBIDDEN';
  end if;

  if v_claim.status = 'collected' then return v_claim; end if;
  if v_claim.status <> 'pickup_pending' then raise exception 'INVALID_STATE'; end if;

  insert into public.claim_confirmations (claim_id, actor_id, confirmation_type)
  values (p_claim, v_uid, v_type)
  on conflict (claim_id, confirmation_type) do nothing;

  update public.claims
     set handover_confirmed_at = case when v_type = 'handover' and handover_confirmed_at is null then now() else handover_confirmed_at end,
         receipt_confirmed_at = case when v_type = 'receipt' and receipt_confirmed_at is null then now() else receipt_confirmed_at end,
         status = case
           when (v_type = 'handover' or handover_confirmed_at is not null)
            and (v_type = 'receipt' or receipt_confirmed_at is not null)
           then 'collected'
           else status
         end,
         updated_at = now()
   where id = p_claim
  returning * into v_claim;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_uid, 'claim.' || v_type || '_confirmed', 'claim', p_claim::text, jsonb_build_object('status', v_claim.status));

  return v_claim;
end;
$$;

-- 11. Platform stats helper
create or replace function public.get_platform_impact()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_donated int;
  v_reserved int;
  v_collected int;
  v_active int;
  v_completed int;
begin
  perform public.expire_due();

  select coalesce(sum(total_quantity), 0) into v_donated
  from public.listings
  where status in ('active', 'full', 'expired');

  select coalesce(sum(quantity), 0) into v_reserved
  from public.claims
  where status in ('reserved', 'pickup_pending');

  select coalesce(sum(quantity), 0), count(*) into v_collected, v_completed
  from public.claims
  where status = 'collected';

  select count(*) into v_active
  from public.listings
  where status = 'active' and available_quantity > 0;

  return jsonb_build_object(
    'portions_donated', v_donated,
    'portions_reserved', v_reserved,
    'portions_collected', v_collected,
    'active_donations', v_active,
    'completed_collections', v_completed
  );
end;
$$;

-- 12. Restrict function execution explicitly
revoke all on function public.expire_due() from public, anon, authenticated;
revoke all on function public.publish_listing(uuid) from public, anon;
revoke all on function public.reserve_portions(uuid, int, text, text) from public, anon;
revoke all on function public.cancel_claim(uuid) from public, anon;
revoke all on function public.cancel_listing(uuid) from public, anon;
revoke all on function public.issue_pickup_token(uuid, text, timestamptz) from public, anon;
revoke all on function public.verify_pickup(uuid, text) from public, anon;
revoke all on function public.confirm_claim(uuid) from public, anon;
revoke all on function public.get_public_listings(text, text, boolean, text, boolean, int, int) from public;
revoke all on function public.get_platform_impact() from public;

grant execute on function public.publish_listing(uuid) to authenticated;
grant execute on function public.reserve_portions(uuid, int, text, text) to authenticated;
grant execute on function public.cancel_claim(uuid) to authenticated;
grant execute on function public.cancel_listing(uuid) to authenticated;
grant execute on function public.issue_pickup_token(uuid, text, timestamptz) to authenticated;
grant execute on function public.verify_pickup(uuid, text) to authenticated;
grant execute on function public.confirm_claim(uuid) to authenticated;
grant execute on function public.get_public_listings(text, text, boolean, text, boolean, int, int) to anon, authenticated;
grant execute on function public.get_platform_impact() to anon, authenticated;
