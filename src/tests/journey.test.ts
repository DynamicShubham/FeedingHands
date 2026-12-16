import { beforeEach, describe, expect, it } from "vitest";
import { ListingInputSchema } from "@/features/donation/schema";
import { DEMO_ACCOUNTS, resetDemoStore } from "@/lib/store";
import { getPlatformImpactStats } from "@/services/analytics";
import { cancelClaim, reservePortions } from "@/services/claims";
import {
  confirmListingLocation,
  createListing,
  getPublicFeed,
  publishListing,
} from "@/services/listings";
import {
  confirmClaimParticipant,
  issuePickupToken,
  verifyPickupCode,
} from "@/services/pickup-token";

const donorKes = DEMO_ACCOUNTS.find((a) => a.id === "demo-donor-kes")!;
const donorSpice = DEMO_ACCOUNTS.find((a) => a.id === "demo-donor-spice")!;
const claimerAarav = DEMO_ACCOUNTS.find((a) => a.id === "demo-claimer-aarav")!;
const claimerAsha = DEMO_ACCOUNTS.find((a) => a.id === "demo-claimer-asha")!;

describe("Feeding Hand end-to-end journey & security rules", () => {
  beforeEach(() => {
    resetDemoStore();
  });

  it("enforces schema rules (BR-02 deadline <= expiry, allergen consistency)", () => {
    const now = Date.now();
    const badAllergen = ListingInputSchema.safeParse({
      food_name: "Thali",
      total_quantity: 10,
      unit: "portions",
      food_type: "vegetarian",
      allergen_status: "known",
      allergens: [],
      pickup_address: "KES Canteen",
      collection_deadline: new Date(now + 3600_000).toISOString(),
      food_expiry: null,
      donor_confirmed: true,
    });
    expect(badAllergen.success).toBe(false);

    const badDeadline = ListingInputSchema.safeParse({
      food_name: "Thali",
      total_quantity: 10,
      unit: "portions",
      food_type: "vegetarian",
      allergen_status: "unknown",
      allergens: [],
      pickup_address: "KES Canteen",
      collection_deadline: new Date(now + 7200_000).toISOString(),
      food_expiry: new Date(now + 3600_000).toISOString(),
      donor_confirmed: true,
    });
    expect(badDeadline.success).toBe(false);
  });

  it("blocks publishing until location is confirmed, then completes full donor -> claimer -> QR -> dual confirmation journey", () => {
    const futureDeadline = new Date(Date.now() + 3 * 3600_000).toISOString();
    const futureExpiry = new Date(Date.now() + 5 * 3600_000).toISOString();

    const parsed = ListingInputSchema.parse({
      food_name: "40 Vegetarian Thalis",
      total_quantity: 40,
      unit: "thalis",
      food_type: "vegetarian",
      allergen_status: "unknown",
      allergens: [],
      pickup_address: "KES College Canteen, Ground Floor",
      collection_deadline: futureDeadline,
      food_expiry: futureExpiry,
      donor_confirmed: true,
    });

    const draft = createListing(donorKes, parsed);
    expect(draft.status).toBe("pending_confirmation");

    // Publishing before location confirmation must fail
    expect(() => publishListing(donorKes, draft.id)).toThrow(
      /location confirmation is required/i
    );

    // Other donor cannot confirm location or publish
    expect(() =>
      confirmListingLocation(donorSpice, draft.id, {
        pickup_address: "Hijacked address",
        mode: "manual_text_confirmed",
      })
    ).toThrow(/own listings/i);

    const locConfirmed = confirmListingLocation(donorKes, draft.id, {
      pickup_address: "KES College Canteen, Ground Floor",
      mode: "manual_text_confirmed",
    });
    expect(locConfirmed.location_confirmed_at).not.toBeNull();

    const published = publishListing(donorKes, draft.id);
    expect(published.status).toBe("active");

    // Claimer discovers in feed and reserves 5 portions
    const feed = getPublicFeed();
    expect(feed.some((l) => l.id === published.id)).toBe(true);

    const claim = reservePortions(claimerAarav, published.id, 5);
    expect(claim.status).toBe("reserved");

    const afterReserve = getPublicFeed().find((l) => l.id === published.id)!;
    expect(afterReserve.available_quantity).toBe(35);

    // Claimer issues QR credential
    const issued = issuePickupToken(claimerAarav, claim.id);
    expect(issued.qr_payload).toMatch(new RegExp(`^fh1\\.${claim.id}\\.`));

    // Another donor cannot verify this token
    expect(() => verifyPickupCode(donorSpice, issued.qr_payload)).toThrow(
      /different donor/i
    );

    // Wrong token rejected
    expect(() =>
      verifyPickupCode(donorKes, `fh1.${claim.id}.wrongtoken`)
    ).toThrow(/Invalid pickup credential/i);

    // Donor verifies real code -> moves to pickup_pending (not collected yet)
    const verified = verifyPickupCode(donorKes, issued.qr_payload);
    expect(verified.claim.status).toBe("pickup_pending");

    // Reusing the same token must be rejected
    expect(() => verifyPickupCode(donorKes, issued.qr_payload)).toThrow(
      /already been used/i
    );

    // Donor confirms handover -> still pickup_pending until claimer confirms receipt
    const afterHandover = confirmClaimParticipant(donorKes, claim.id);
    expect(afterHandover.status).toBe("pickup_pending");
    expect(afterHandover.handover_confirmed_at).not.toBeNull();
    expect(afterHandover.receipt_confirmed_at).toBeNull();

    // Claimer confirms receipt -> transitions to collected
    const completed = confirmClaimParticipant(claimerAarav, claim.id);
    expect(completed.status).toBe("collected");
    expect(completed.receipt_confirmed_at).not.toBeNull();

    const impact = getPlatformImpactStats();
    expect(impact.portions_collected).toBeGreaterThanOrEqual(5);
  });

  it("prevents overselling and restores stock on cancellation", () => {
    // Seeded biryani listing has 10 portions
    const c1 = reservePortions(claimerAarav, "lst-seed-biryani", 7);
    expect(c1.quantity).toBe(7);

    // Attempting to reserve 7 more when only 3 remain must fail
    expect(() => reservePortions(claimerAsha, "lst-seed-biryani", 7)).toThrow(
      /Only 3 portions remaining/i
    );

    // Reserving remaining 3 succeeds and marks listing full
    const c2 = reservePortions(claimerAsha, "lst-seed-biryani", 3);
    expect(c2.quantity).toBe(3);

    // Cancelling c1 restores 7 portions and reopens listing
    const cancelled = cancelClaim(claimerAarav, c1.id);
    expect(cancelled.status).toBe("cancelled");

    const listing = getPublicFeed().find((l) => l.id === "lst-seed-biryani")!;
    expect(listing.available_quantity).toBe(7);
  });
});
