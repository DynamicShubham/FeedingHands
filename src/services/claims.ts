import crypto from "node:crypto";
import { getIntegrationConfigStatus } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { expireDueRecords, getStore, mutateStore } from "@/lib/store";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Claim, DemoAccount, Listing } from "@/types/domain";

export interface EnrichedClaim extends Claim {
  listing: Pick<
    Listing,
    | "id"
    | "food_name"
    | "unit"
    | "food_type"
    | "allergens"
    | "allergen_status"
    | "pickup_address"
    | "area_label"
    | "collection_deadline"
    | "food_expiry"
    | "donor_id"
    | "donor_name"
    | "donor_organisation"
    | "status"
    | "location_verification_mode"
  >;
  has_live_token: boolean;
  live_token_expires_at: string | null;
}

function mapSupabaseClaim(row: Record<string, unknown>): Claim {
  return {
    id: String(row.id),
    listing_id: String(row.listing_id),
    claimer_id: String(row.claimer_id),
    claimer_name: String(row.claimer_name ?? "Claimer"),
    claimer_organisation: String(row.claimer_organisation ?? ""),
    quantity: Number(row.quantity),
    status: String(row.status) as Claim["status"],
    handover_confirmed_at: row.handover_confirmed_at
      ? String(row.handover_confirmed_at)
      : null,
    receipt_confirmed_at: row.receipt_confirmed_at
      ? String(row.receipt_confirmed_at)
      : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

export async function reservePortions(
  claimer: DemoAccount,
  listingId: string,
  quantity: number,
  options?: { idempotencyKey?: string; requestHash?: string }
): Promise<Claim> {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new AppError(
      "VALIDATION_ERROR",
      422,
      "Requested quantity must be a positive whole number."
    );
  }

  if (!claimer.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("reserve_portions", {
      p_listing: listingId,
      p_qty: quantity,
      p_idempotency_key: options?.idempotencyKey ?? null,
      p_request_hash: options?.requestHash ?? null,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not reserve portions.");
    }
    return mapSupabaseClaim({
      ...data,
      claimer_name: claimer.name,
      claimer_organisation: claimer.organisation_name,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);

    if (options?.idempotencyKey) {
      const existingIdem = state.idempotency_keys.find(
        (k) => k.user_id === claimer.id && k.key === options.idempotencyKey
      );
      if (existingIdem) {
        if (
          options.requestHash &&
          existingIdem.request_hash !== options.requestHash
        ) {
          throw new AppError(
            "INVALID_STATE",
            409,
            "Idempotency-Key reused with different reservation parameters."
          );
        }
        const existingClaim = state.claims.find(
          (c) => c.id === existingIdem.claim_id
        );
        if (existingClaim) return existingClaim;
      }
    }

    const listing = state.listings.find((l) => l.id === listingId);
    if (!listing) {
      throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
    }

    const nowMs = Date.now();
    if (
      listing.status !== "active" ||
      Date.parse(listing.collection_deadline) <= nowMs ||
      (listing.food_expiry && Date.parse(listing.food_expiry) <= nowMs)
    ) {
      throw new AppError(
        "INVALID_STATE",
        409,
        "This donation listing is no longer open for reservations."
      );
    }

    if (listing.available_quantity < quantity) {
      throw new AppError(
        "INSUFFICIENT_STOCK",
        409,
        listing.available_quantity === 0
          ? "All portions have just been reserved."
          : `Only ${listing.available_quantity} ${listing.unit} remaining.`,
        { available_quantity: listing.available_quantity }
      );
    }

    const now = new Date(nowMs).toISOString();
    listing.available_quantity -= quantity;
    if (listing.available_quantity === 0) {
      listing.status = "full";
    }
    listing.updated_at = now;

    const claim: Claim = {
      id: `clm-${crypto.randomUUID().slice(0, 8)}`,
      listing_id: listing.id,
      claimer_id: claimer.id,
      claimer_name: claimer.name,
      claimer_organisation: claimer.organisation_name,
      quantity,
      status: "reserved",
      handover_confirmed_at: null,
      receipt_confirmed_at: null,
      created_at: now,
      updated_at: now,
    };

    state.claims.unshift(claim);
    if (options?.idempotencyKey) {
      state.idempotency_keys.push({
        user_id: claimer.id,
        key: options.idempotencyKey,
        request_hash: options.requestHash ?? "",
        claim_id: claim.id,
        created_at: now,
      });
    }

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: claimer.id,
      action: "claim.reserved",
      entity_type: "claim",
      entity_id: claim.id,
      metadata: {
        listing_id: listing.id,
        quantity,
        remaining: listing.available_quantity,
      },
      created_at: now,
    });
    return claim;
  });
}

export async function cancelClaim(
  claimer: DemoAccount,
  claimId: string
): Promise<Claim> {
  if (!claimer.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("cancel_claim", {
      p_claim: claimId,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not cancel claim.");
    }
    return mapSupabaseClaim({
      ...data,
      claimer_name: claimer.name,
      claimer_organisation: claimer.organisation_name,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) {
      throw new AppError("NOT_FOUND", 404, "Claim not found.");
    }
    if (claim.claimer_id !== claimer.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "You can only cancel your own reservations."
      );
    }
    if (claim.status === "cancelled") {
      return claim;
    }
    if (claim.status !== "reserved") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Cannot cancel a claim in '${claim.status}' status.`
      );
    }

    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    claim.status = "cancelled";
    claim.updated_at = now;

    for (const tok of state.pickup_tokens) {
      if (tok.claim_id === claim.id && !tok.used_at && !tok.revoked_at) {
        tok.revoked_at = now;
      }
    }

    const listing = state.listings.find((l) => l.id === claim.listing_id);
    if (listing && listing.status !== "cancelled" && listing.status !== "expired") {
      listing.available_quantity = Math.min(
        listing.total_quantity,
        listing.available_quantity + claim.quantity
      );
      const stillValid =
        Date.parse(listing.collection_deadline) > nowMs &&
        (!listing.food_expiry || Date.parse(listing.food_expiry) > nowMs);
      if (listing.status === "full" && stillValid && listing.available_quantity > 0) {
        listing.status = "active";
      }
      listing.updated_at = now;
    }

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: claimer.id,
      action: "claim.cancelled",
      entity_type: "claim",
      entity_id: claim.id,
      metadata: { quantity: claim.quantity },
      created_at: now,
    });
    return claim;
  });
}

function enrichClaims(claims: Claim[]): EnrichedClaim[] {
  const store = getStore();
  const nowMs = Date.now();
  return claims
    .map((claim) => {
      const listing = store.listings.find((l) => l.id === claim.listing_id);
      if (!listing) return null;
      const liveToken = store.pickup_tokens.find(
        (t) =>
          t.claim_id === claim.id &&
          !t.used_at &&
          !t.revoked_at &&
          Date.parse(t.expires_at) > nowMs
      );
      return {
        ...claim,
        listing: {
          id: listing.id,
          food_name: listing.food_name,
          unit: listing.unit,
          food_type: listing.food_type,
          allergens: listing.allergens,
          allergen_status: listing.allergen_status,
          pickup_address: listing.pickup_address,
          area_label: listing.area_label,
          collection_deadline: listing.collection_deadline,
          food_expiry: listing.food_expiry,
          donor_id: listing.donor_id,
          donor_name: listing.donor_name,
          donor_organisation: listing.donor_organisation,
          status: listing.status,
          location_verification_mode: listing.location_verification_mode,
        },
        has_live_token: Boolean(liveToken),
        live_token_expires_at: liveToken?.expires_at ?? null,
      };
    })
    .filter((c): c is EnrichedClaim => c !== null)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export async function getClaimsForUser(
  user: DemoAccount
): Promise<EnrichedClaim[]> {
  if (!user.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("claims")
      .select(
        `
        *,
        listings:listing_id (
          id, food_name, unit, food_type, allergens, allergen_status,
          pickup_address, area_label, collection_deadline, food_expiry,
          donor_id, status, location_verification_mode
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      mapSupabaseError(error, "Could not load reservations.");
    }

    return ((data as Array<Record<string, unknown>>) || [])
      .map((row): EnrichedClaim | null => {
        const l = row.listings as Record<string, unknown> | null;
        if (!l) return null;
        return {
          ...mapSupabaseClaim({
            ...row,
            claimer_name: user.role === "claimer" ? user.name : "Claimer",
          }),
          listing: {
            id: String(l.id),
            food_name: String(l.food_name),
            unit: String(l.unit),
            food_type: String(l.food_type) as Listing["food_type"],
            allergens: Array.isArray(l.allergens)
              ? l.allergens.map(String)
              : [],
            allergen_status: String(
              l.allergen_status
            ) as Listing["allergen_status"],
            pickup_address: String(l.pickup_address),
            area_label: String(l.area_label ?? ""),
            collection_deadline: String(l.collection_deadline),
            food_expiry: l.food_expiry ? String(l.food_expiry) : null,
            donor_id: String(l.donor_id),
            donor_name: user.role === "donor" ? user.name : "Donor",
            donor_organisation: "",
            status: String(l.status) as Listing["status"],
            location_verification_mode: (l.location_verification_mode ??
              null) as Listing["location_verification_mode"],
          },
          has_live_token: false,
          live_token_expires_at: null,
        };
      })
      .filter((c): c is EnrichedClaim => c !== null);
  }

  mutateStore((s) => expireDueRecords(s));
  const store = getStore();
  if (user.role === "claimer") {
    return enrichClaims(store.claims.filter((c) => c.claimer_id === user.id));
  }
  const ownedListingIds = new Set(
    store.listings.filter((l) => l.donor_id === user.id).map((l) => l.id)
  );
  return enrichClaims(
    store.claims.filter((c) => ownedListingIds.has(c.listing_id))
  );
}

export async function getClaimForParticipant(
  user: DemoAccount,
  claimId: string
): Promise<EnrichedClaim> {
  const all = await getClaimsForUser(user);
  const found = all.find((c) => c.id === claimId);
  if (!found) {
    throw new AppError("NOT_FOUND", 404, "Claim not found or access denied.");
  }
  return found;
}
