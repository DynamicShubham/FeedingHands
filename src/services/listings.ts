import crypto from "node:crypto";
import type { ListingInput } from "@/features/donation/schema";
import { getIntegrationConfigStatus } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { expireDueRecords, getStore, mutateStore } from "@/lib/store";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deriveAreaLabel } from "@/services/location";
import type { DemoAccount, FoodType, Listing } from "@/types/domain";

function mapSupabaseListingRow(
  row: Record<string, unknown>,
  donorMeta?: { name?: string; organisation?: string; verification?: string }
): Listing {
  return {
    id: String(row.id),
    donor_id: String(row.donor_id),
    donor_name: String(row.donor_name ?? donorMeta?.name ?? "Donor"),
    donor_organisation: String(
      row.donor_organisation ?? donorMeta?.organisation ?? ""
    ),
    donor_verification_status: (row.donor_verification_status ??
      donorMeta?.verification ??
      "contact_verified") as Listing["donor_verification_status"],
    food_name: String(row.food_name),
    unit: String(row.unit),
    total_quantity: Number(row.total_quantity),
    available_quantity: Number(row.available_quantity),
    food_type: (row.food_type ?? "unknown") as FoodType,
    allergens: Array.isArray(row.allergens)
      ? row.allergens.map(String)
      : [],
    allergen_status: (row.allergen_status ??
      "unknown") as Listing["allergen_status"],
    pickup_address: row.pickup_address
      ? String(row.pickup_address)
      : `Area: ${String(row.area_label || "Confirmed pickup point")}`,
    area_label: String(row.area_label ?? ""),
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    location_verification_mode: (row.location_verification_mode ??
      null) as Listing["location_verification_mode"],
    location_confirmed_at: row.location_confirmed_at
      ? String(row.location_confirmed_at)
      : null,
    collection_deadline: String(row.collection_deadline),
    food_expiry: row.food_expiry ? String(row.food_expiry) : null,
    notes: row.notes ? String(row.notes) : null,
    donor_confirmed_at: row.donor_confirmed_at
      ? String(row.donor_confirmed_at)
      : null,
    status: String(row.status) as Listing["status"],
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

export async function createListing(
  donor: DemoAccount,
  input: ListingInput
): Promise<Listing> {
  const deadlineMs = Date.parse(input.collection_deadline);
  const nowMs = Date.now();
  if (deadlineMs <= nowMs) {
    throw new AppError(
      "VALIDATION_ERROR",
      422,
      "Collection deadline must be in the future."
    );
  }
  if (input.food_expiry && Date.parse(input.food_expiry) <= nowMs) {
    throw new AppError(
      "VALIDATION_ERROR",
      422,
      "Food expiry must be in the future."
    );
  }

  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("listings")
      .insert({
        donor_id: donor.id,
        food_name: input.food_name,
        unit: input.unit,
        total_quantity: input.total_quantity,
        available_quantity: input.total_quantity,
        food_type: input.food_type,
        allergens: input.allergens,
        allergen_status: input.allergen_status,
        pickup_address: input.pickup_address,
        area_label: deriveAreaLabel(input.pickup_address),
        collection_deadline: new Date(input.collection_deadline).toISOString(),
        food_expiry: input.food_expiry
          ? new Date(input.food_expiry).toISOString()
          : null,
        notes: input.notes ?? null,
        donor_confirmed_at: now,
        status: "pending_confirmation",
      })
      .select("*")
      .single();

    if (error || !data) {
      mapSupabaseError(error, "Could not save donation draft.");
    }
    return mapSupabaseListingRow(data, {
      name: donor.name,
      organisation: donor.organisation_name,
      verification: donor.verification_status,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const now = new Date().toISOString();
    const listing: Listing = {
      id: `lst-${crypto.randomUUID().slice(0, 8)}`,
      donor_id: donor.id,
      donor_name: donor.name,
      donor_organisation: donor.organisation_name,
      donor_verification_status: donor.verification_status,
      food_name: input.food_name,
      unit: input.unit,
      total_quantity: input.total_quantity,
      available_quantity: input.total_quantity,
      food_type: input.food_type,
      allergens: input.allergens,
      allergen_status: input.allergen_status,
      pickup_address: input.pickup_address,
      area_label: deriveAreaLabel(input.pickup_address),
      latitude: null,
      longitude: null,
      location_verification_mode: null,
      location_confirmed_at: null,
      collection_deadline: new Date(input.collection_deadline).toISOString(),
      food_expiry: input.food_expiry
        ? new Date(input.food_expiry).toISOString()
        : null,
      notes: input.notes ?? null,
      donor_confirmed_at: now,
      status: "pending_confirmation",
      created_at: now,
      updated_at: now,
    };

    state.listings.unshift(listing);
    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: donor.id,
      action: "listing.created",
      entity_type: "listing",
      entity_id: listing.id,
      metadata: { food_name: listing.food_name, quantity: listing.total_quantity },
      created_at: now,
    });
    return listing;
  });
}

export async function confirmListingLocation(
  donor: DemoAccount,
  listingId: string,
  payload: {
    pickup_address: string;
    area_label?: string;
    latitude?: number | null;
    longitude?: number | null;
    mode: "geocoded" | "manual_text_confirmed";
  }
): Promise<Listing> {
  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("listings")
      .update({
        pickup_address: payload.pickup_address,
        area_label:
          payload.area_label?.trim() || deriveAreaLabel(payload.pickup_address),
        latitude: payload.latitude ?? null,
        longitude: payload.longitude ?? null,
        location_verification_mode: payload.mode,
        location_confirmed_at: now,
        updated_at: now,
      })
      .eq("id", listingId)
      .eq("donor_id", donor.id)
      .select("*")
      .single();

    if (error || !data) {
      mapSupabaseError(error, "Could not confirm pickup location.");
    }
    return mapSupabaseListingRow(data, {
      name: donor.name,
      organisation: donor.organisation_name,
      verification: donor.verification_status,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const listing = state.listings.find((l) => l.id === listingId);
    if (!listing) {
      throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
    }
    if (listing.donor_id !== donor.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "You can only confirm location for your own listings."
      );
    }
    if (listing.status === "cancelled" || listing.status === "expired") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Cannot confirm location for a ${listing.status} listing.`
      );
    }

    const now = new Date().toISOString();
    listing.pickup_address = payload.pickup_address;
    listing.area_label =
      payload.area_label?.trim() || deriveAreaLabel(payload.pickup_address);
    listing.latitude = payload.latitude ?? null;
    listing.longitude = payload.longitude ?? null;
    listing.location_verification_mode = payload.mode;
    listing.location_confirmed_at = now;
    listing.updated_at = now;

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: donor.id,
      action: "listing.location_confirmed",
      entity_type: "listing",
      entity_id: listing.id,
      metadata: { mode: payload.mode },
      created_at: now,
    });
    return listing;
  });
}

export async function publishListing(
  donor: DemoAccount,
  listingId: string
): Promise<Listing> {
  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("publish_listing", {
      p_listing: listingId,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not publish listing.");
    }
    return mapSupabaseListingRow(data, {
      name: donor.name,
      organisation: donor.organisation_name,
      verification: donor.verification_status,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const listing = state.listings.find((l) => l.id === listingId);
    if (!listing) {
      throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
    }
    if (listing.donor_id !== donor.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "You can only publish your own listings."
      );
    }
    if (listing.status === "active") {
      return listing;
    }
    if (listing.status !== "pending_confirmation" && listing.status !== "draft") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Listing cannot be published from status '${listing.status}'.`
      );
    }
    if (!listing.donor_confirmed_at) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "Donor confirmation of food details is required before publishing."
      );
    }
    if (!listing.location_confirmed_at || !listing.pickup_address) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "Pickup location confirmation is required before publishing."
      );
    }

    const nowMs = Date.now();
    if (Date.parse(listing.collection_deadline) <= nowMs) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "Collection deadline has already passed. Update the deadline before publishing."
      );
    }
    if (listing.food_expiry && Date.parse(listing.food_expiry) <= nowMs) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "Food expiry time has already passed."
      );
    }

    const now = new Date(nowMs).toISOString();
    listing.status = "active";
    listing.updated_at = now;

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: donor.id,
      action: "listing.published",
      entity_type: "listing",
      entity_id: listing.id,
      metadata: { food_name: listing.food_name },
      created_at: now,
    });
    return listing;
  });
}

export async function cancelListing(
  donor: DemoAccount,
  listingId: string
): Promise<Listing> {
  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("cancel_listing", {
      p_listing: listingId,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not cancel listing.");
    }
    return mapSupabaseListingRow(data, {
      name: donor.name,
      organisation: donor.organisation_name,
      verification: donor.verification_status,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const listing = state.listings.find((l) => l.id === listingId);
    if (!listing) {
      throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
    }
    if (listing.donor_id !== donor.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "You can only cancel your own listings."
      );
    }
    if (listing.status === "cancelled") {
      return listing;
    }

    const now = new Date().toISOString();
    listing.status = "cancelled";
    listing.updated_at = now;

    for (const claim of state.claims) {
      if (
        claim.listing_id === listing.id &&
        (claim.status === "reserved" || claim.status === "pickup_pending")
      ) {
        claim.status = "cancelled";
        claim.updated_at = now;
        for (const tok of state.pickup_tokens) {
          if (tok.claim_id === claim.id && !tok.used_at && !tok.revoked_at) {
            tok.revoked_at = now;
          }
        }
      }
    }

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: donor.id,
      action: "listing.cancelled",
      entity_type: "listing",
      entity_id: listing.id,
      metadata: {},
      created_at: now,
    });
    return listing;
  });
}

export async function updateListing(
  donor: DemoAccount,
  listingId: string,
  patch: {
    food_name?: string;
    total_quantity?: number;
    unit?: string;
    food_type?: FoodType;
    allergen_status?: "known" | "confirmed_none" | "unknown";
    allergens?: string[];
    pickup_address?: string;
    collection_deadline?: string;
    food_expiry?: string | null;
    notes?: string | null;
  }
): Promise<Listing> {
  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data: existing, error: fetchErr } = await supabase
      .from("listings")
      .select("*")
      .eq("id", listingId)
      .eq("donor_id", donor.id)
      .single();
    if (fetchErr || !existing) {
      mapSupabaseError(fetchErr, "Listing not found.");
    }
    const cur = mapSupabaseListingRow(existing);
    const claimed = cur.total_quantity - cur.available_quantity;
    if (patch.total_quantity !== undefined && patch.total_quantity < claimed) {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Cannot reduce total quantity below already-claimed portions (${claimed}).`
      );
    }

    const addressChanged =
      patch.pickup_address && patch.pickup_address !== cur.pickup_address;
    const updateBody: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.food_name !== undefined) updateBody.food_name = patch.food_name;
    if (patch.unit !== undefined) updateBody.unit = patch.unit;
    if (patch.food_type !== undefined) updateBody.food_type = patch.food_type;
    if (patch.allergen_status !== undefined)
      updateBody.allergen_status = patch.allergen_status;
    if (patch.allergens !== undefined) updateBody.allergens = patch.allergens;
    if (patch.collection_deadline !== undefined)
      updateBody.collection_deadline = new Date(
        patch.collection_deadline
      ).toISOString();
    if (patch.food_expiry !== undefined)
      updateBody.food_expiry = patch.food_expiry
        ? new Date(patch.food_expiry).toISOString()
        : null;
    if (patch.notes !== undefined) updateBody.notes = patch.notes;
    if (patch.total_quantity !== undefined) {
      updateBody.total_quantity = patch.total_quantity;
      updateBody.available_quantity = patch.total_quantity - claimed;
      if (cur.status === "active" && patch.total_quantity - claimed === 0) {
        updateBody.status = "full";
      }
    }
    if (addressChanged && patch.pickup_address) {
      updateBody.pickup_address = patch.pickup_address;
      updateBody.area_label = deriveAreaLabel(patch.pickup_address);
      updateBody.latitude = null;
      updateBody.longitude = null;
      updateBody.location_confirmed_at = null;
      updateBody.location_verification_mode = null;
      updateBody.status = "pending_confirmation";
    }

    const { data: updated, error: updErr } = await supabase
      .from("listings")
      .update(updateBody)
      .eq("id", listingId)
      .eq("donor_id", donor.id)
      .select("*")
      .single();
    if (updErr || !updated) {
      mapSupabaseError(updErr, "Could not update listing.");
    }
    return mapSupabaseListingRow(updated, {
      name: donor.name,
      organisation: donor.organisation_name,
      verification: donor.verification_status,
    });
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const listing = state.listings.find((l) => l.id === listingId);
    if (!listing) {
      throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
    }
    if (listing.donor_id !== donor.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "You can only edit your own listings."
      );
    }
    if (!["draft", "pending_confirmation", "active"].includes(listing.status)) {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Cannot edit a listing in '${listing.status}' status.`
      );
    }

    const claimedCount = listing.total_quantity - listing.available_quantity;
    if (patch.total_quantity !== undefined) {
      if (patch.total_quantity < claimedCount) {
        throw new AppError(
          "INVALID_STATE",
          409,
          `Cannot reduce total quantity below already-claimed portions (${claimedCount}).`
        );
      }
      listing.total_quantity = patch.total_quantity;
      listing.available_quantity = patch.total_quantity - claimedCount;
      if (listing.status === "active" && listing.available_quantity === 0) {
        listing.status = "full";
      }
    }

    const nextAllergenStatus = patch.allergen_status ?? listing.allergen_status;
    const nextAllergens = patch.allergens ?? listing.allergens;
    if (nextAllergenStatus === "known" && nextAllergens.length === 0) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "List at least one allergen when allergen status is 'known'."
      );
    }
    if (nextAllergenStatus === "confirmed_none" && nextAllergens.length > 0) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "Remove allergens when status is 'confirmed_none'."
      );
    }

    const nextDeadline = patch.collection_deadline ?? listing.collection_deadline;
    const nextExpiry =
      patch.food_expiry !== undefined ? patch.food_expiry : listing.food_expiry;
    if (nextExpiry && Date.parse(nextDeadline) > Date.parse(nextExpiry)) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        "Collection deadline cannot be later than food expiry."
      );
    }

    if (patch.pickup_address && patch.pickup_address !== listing.pickup_address) {
      const hasOpenClaims = state.claims.some(
        (c) =>
          c.listing_id === listing.id &&
          (c.status === "reserved" || c.status === "pickup_pending")
      );
      if (hasOpenClaims) {
        throw new AppError(
          "INVALID_STATE",
          409,
          "Cannot change pickup address while open reservations exist."
        );
      }
      listing.pickup_address = patch.pickup_address;
      listing.area_label = deriveAreaLabel(patch.pickup_address);
      listing.latitude = null;
      listing.longitude = null;
      listing.location_confirmed_at = null;
      listing.location_verification_mode = null;
      listing.status = "pending_confirmation";
    }

    if (patch.food_name !== undefined) listing.food_name = patch.food_name;
    if (patch.unit !== undefined) listing.unit = patch.unit;
    if (patch.food_type !== undefined) listing.food_type = patch.food_type;
    listing.allergen_status = nextAllergenStatus;
    listing.allergens = nextAllergens;
    listing.collection_deadline = new Date(nextDeadline).toISOString();
    listing.food_expiry = nextExpiry ? new Date(nextExpiry).toISOString() : null;
    if (patch.notes !== undefined) listing.notes = patch.notes;
    listing.updated_at = new Date().toISOString();

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: donor.id,
      action: "listing.updated",
      entity_type: "listing",
      entity_id: listing.id,
      metadata: { status: listing.status },
      created_at: listing.updated_at,
    });

    return listing;
  });
}

export async function getPublicFeed(
  filters?: {
    food_type?: FoodType | "all";
    only_available?: boolean;
    exclude_unknown_allergens?: boolean;
    exclude_allergen?: string;
    query?: string;
    limit?: number;
    offset?: number;
  },
  session?: DemoAccount | null
): Promise<Listing[]> {
  if (
    session &&
    !session.is_demo &&
    getIntegrationConfigStatus().supabase_configured
  ) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_public_listings", {
      p_food_type:
        filters?.food_type && filters.food_type !== "all"
          ? filters.food_type
          : null,
      p_exclude_allergen: filters?.exclude_allergen ?? null,
      p_exclude_unknown_allergens: filters?.exclude_unknown_allergens ?? false,
      p_query: filters?.query ?? null,
      p_only_available: filters?.only_available ?? true,
      p_limit: filters?.limit ?? 20,
      p_offset: filters?.offset ?? 0,
    });
    if (error) {
      mapSupabaseError(error, "Could not load public food listings.");
    }
    return ((data as Array<Record<string, unknown>>) || []).map((r) =>
      mapSupabaseListingRow(r)
    );
  }

  const store = getStore();
  mutateStore((s) => expireDueRecords(s));

  const q = filters?.query?.trim().toLowerCase() ?? "";
  const excl = filters?.exclude_allergen?.trim().toLowerCase() ?? "";
  const onlyAvailable = filters?.only_available ?? true;
  const limit = Math.min(Math.max(filters?.limit ?? 20, 1), 50);
  const offset = Math.max(filters?.offset ?? 0, 0);

  return store.listings
    .filter((l) => {
      if (onlyAvailable) {
        if (l.status !== "active" || l.available_quantity <= 0) return false;
      } else {
        if (l.status !== "active" && l.status !== "full") return false;
      }
      if (
        filters?.food_type &&
        filters.food_type !== "all" &&
        l.food_type !== filters.food_type
      ) {
        return false;
      }
      if (filters?.exclude_unknown_allergens && l.allergen_status === "unknown") {
        return false;
      }
      if (excl) {
        if (l.allergen_status === "unknown") return false;
        if (l.allergens.some((a) => a.toLowerCase().includes(excl))) return false;
      }
      if (q) {
        const hay = `${l.food_name} ${l.pickup_address} ${l.donor_name} ${l.area_label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        Date.parse(a.collection_deadline) - Date.parse(b.collection_deadline)
    )
    .slice(offset, offset + limit)
    .map((l) => ({
      ...l,
      // D-010 privacy: expose area_label publicly before reservation
      pickup_address:
        l.area_label || "Exact address shown after reservation",
    }));
}

export async function getListingById(
  listingId: string,
  session?: DemoAccount | null
): Promise<Listing> {
  if (
    session &&
    !session.is_demo &&
    getIntegrationConfigStatus().supabase_configured
  ) {
    const supabase = await createSupabaseServerClient();
    // Try RLS-protected direct select first (succeeds for owner or claim holder)
    const { data: full } = await supabase
      .from("listings")
      .select("*")
      .eq("id", listingId)
      .single();
    if (full) {
      return mapSupabaseListingRow(full);
    }
    // Otherwise check public listings RPC (hides exact address until reserved)
    const { data: pub } = await supabase.rpc("get_public_listings", {
      p_only_available: false,
      p_limit: 50,
      p_offset: 0,
    });
    const match = ((pub as Array<Record<string, unknown>>) || []).find(
      (r) => String(r.id) === listingId
    );
    if (!match) {
      throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
    }
    return mapSupabaseListingRow(match);
  }

  mutateStore((s) => expireDueRecords(s));
  const store = getStore();
  const listing = store.listings.find((l) => l.id === listingId);
  if (!listing) {
    throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
  }

  const isOwner = session && listing.donor_id === session.id;
  const isClaimHolder =
    session &&
    store.claims.some(
      (c) =>
        c.listing_id === listing.id &&
        c.claimer_id === session.id &&
        (c.status === "reserved" ||
          c.status === "pickup_pending" ||
          c.status === "collected")
    );

  if (isOwner || isClaimHolder || !session) {
    return listing;
  }

  return {
    ...listing,
    pickup_address:
      listing.area_label
        ? `${listing.area_label} (exact address revealed after reserving)`
        : "Exact address revealed after reservation",
  };
}

export async function getDonorListings(donor: DemoAccount): Promise<Listing[]> {
  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("listings")
      .select("*")
      .eq("donor_id", donor.id)
      .order("created_at", { ascending: false });
    if (error) {
      mapSupabaseError(error, "Could not load your listings.");
    }
    return (data || []).map((r) =>
      mapSupabaseListingRow(r, {
        name: donor.name,
        organisation: donor.organisation_name,
        verification: donor.verification_status,
      })
    );
  }

  mutateStore((s) => expireDueRecords(s));
  return getStore()
    .listings.filter((l) => l.donor_id === donor.id)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
