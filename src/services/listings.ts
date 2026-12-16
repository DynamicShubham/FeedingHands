import crypto from "node:crypto";
import type { ListingInput } from "@/features/donation/schema";
import { AppError } from "@/lib/errors";
import { expireDueRecords, getStore, mutateStore } from "@/lib/store";
import { deriveAreaLabel } from "@/services/location";
import type { DemoAccount, FoodType, Listing } from "@/types/domain";

export function createListing(donor: DemoAccount, input: ListingInput): Listing {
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

export function confirmListingLocation(
  donor: DemoAccount,
  listingId: string,
  payload: {
    pickup_address: string;
    area_label?: string;
    latitude?: number | null;
    longitude?: number | null;
    mode: "geocoded" | "manual_text_confirmed";
  }
): Listing {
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

export function publishListing(donor: DemoAccount, listingId: string): Listing {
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

export function cancelListing(donor: DemoAccount, listingId: string): Listing {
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

export function getPublicFeed(filters?: {
  food_type?: FoodType | "all";
  only_available?: boolean;
  exclude_unknown_allergens?: boolean;
  query?: string;
}): Listing[] {
  const store = getStore();
  mutateStore((s) => expireDueRecords(s));

  const q = filters?.query?.trim().toLowerCase() ?? "";
  const onlyAvailable = filters?.only_available ?? true;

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
      if (q) {
        const hay = `${l.food_name} ${l.pickup_address} ${l.donor_name} ${l.area_label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        Date.parse(a.collection_deadline) - Date.parse(b.collection_deadline)
    );
}

export function getListingById(listingId: string): Listing {
  mutateStore((s) => expireDueRecords(s));
  const store = getStore();
  const listing = store.listings.find((l) => l.id === listingId);
  if (!listing) {
    throw new AppError("NOT_FOUND", 404, "Donation listing not found.");
  }
  return listing;
}

export function getDonorListings(donorId: string): Listing[] {
  mutateStore((s) => expireDueRecords(s));
  return getStore()
    .listings.filter((l) => l.donor_id === donorId)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
