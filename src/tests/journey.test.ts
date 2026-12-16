import { beforeEach, describe, expect, it } from "vitest";
import {
  AiExtractionResultSchema,
  ListingInputSchema,
} from "@/features/donation/schema";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { DEMO_ACCOUNTS, resetDemoStore } from "@/lib/store";
import {
  createReport,
  listAuditLogs,
  resolveReport,
  reviewVerification,
  submitVerification,
  updateOwnProfile,
} from "@/services/admin";
import { getPlatformImpactStats } from "@/services/analytics";
import { cancelClaim, reservePortions } from "@/services/claims";
import {
  confirmListingLocation,
  createListing,
  getPublicFeed,
  publishListing,
  updateListing,
} from "@/services/listings";
import {
  confirmClaimParticipant,
  issuePickupToken,
  verifyPickupCode,
} from "@/services/pickup-token";
import type { DemoAccount } from "@/types/domain";

const donorKes = DEMO_ACCOUNTS.find((a) => a.id === "demo-donor-kes")!;
const donorSpice = DEMO_ACCOUNTS.find((a) => a.id === "demo-donor-spice")!;
const claimerAarav = DEMO_ACCOUNTS.find((a) => a.id === "demo-claimer-aarav")!;
const claimerAsha = DEMO_ACCOUNTS.find((a) => a.id === "demo-claimer-asha")!;

const testAdmin: DemoAccount = {
  id: "test-admin-1",
  name: "Operator Admin",
  role: "admin",
  organisation_name: "Feeding Hand Ops",
  verification_status: "organisation_reviewed",
  is_demo: false,
  badge_label: "Admin",
};

describe("Feeding Hand end-to-end journey & security rules", () => {
  beforeEach(() => {
    resetDemoStore();
  });

  it("enforces schema rules (BR-02 deadline <= expiry, allergen consistency, untrusted AI output)", () => {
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

    // TC-007: reject negative quantity or unexpected fields from AI output
    const badAi = AiExtractionResultSchema.safeParse({
      food_name: "Thali",
      quantity: -5,
      unit: "portions",
      food_type: "vegetarian",
      location_text: "Canteen",
      collection_deadline_text: null,
      food_expiry_text: null,
      allergens: [],
      allergen_status: "unknown",
      missing_fields: [],
      clarification_questions: [],
    });
    expect(badAi.success).toBe(false);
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

    expect(() => publishListing(donorKes, draft.id)).toThrow(
      /location confirmation is required/i
    );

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

    const feed = getPublicFeed();
    expect(feed.some((l) => l.id === published.id)).toBe(true);

    const claim = reservePortions(claimerAarav, published.id, 5);
    expect(claim.status).toBe("reserved");

    const afterReserve = getPublicFeed().find((l) => l.id === published.id)!;
    expect(afterReserve.available_quantity).toBe(35);

    const issued = issuePickupToken(claimerAarav, claim.id);
    expect(issued.qr_payload).toMatch(new RegExp(`^fh1\\.${claim.id}\\.`));

    expect(() => verifyPickupCode(donorSpice, issued.qr_payload)).toThrow(
      /different donor/i
    );

    expect(() =>
      verifyPickupCode(donorKes, `fh1.${claim.id}.wrongtoken`)
    ).toThrow(/Invalid pickup credential/i);

    const verified = verifyPickupCode(donorKes, issued.qr_payload);
    expect(verified.claim.status).toBe("pickup_pending");

    expect(() => verifyPickupCode(donorKes, issued.qr_payload)).toThrow(
      /already been used/i
    );

    const afterHandover = confirmClaimParticipant(donorKes, claim.id);
    expect(afterHandover.status).toBe("pickup_pending");

    const completed = confirmClaimParticipant(claimerAarav, claim.id);
    expect(completed.status).toBe("collected");

    const impact = getPlatformImpactStats();
    expect(impact.portions_collected).toBeGreaterThanOrEqual(5);
  });

  it("prevents overselling, supports Idempotency-Key, and restores stock on cancellation", () => {
    const c1 = reservePortions(claimerAarav, "lst-seed-biryani", 7, {
      idempotencyKey: "idem-1",
      requestHash: "hash-a",
    });
    expect(c1.quantity).toBe(7);

    // Repeating same Idempotency-Key returns same claim without double reserving
    const c1Retry = reservePortions(claimerAarav, "lst-seed-biryani", 7, {
      idempotencyKey: "idem-1",
      requestHash: "hash-a",
    });
    expect(c1Retry.id).toBe(c1.id);

    // Reusing same Idempotency-Key with different payload is rejected
    expect(() =>
      reservePortions(claimerAarav, "lst-seed-biryani", 2, {
        idempotencyKey: "idem-1",
        requestHash: "hash-b",
      })
    ).toThrow(/Idempotency-Key/i);

    expect(() => reservePortions(claimerAsha, "lst-seed-biryani", 7)).toThrow(
      /Only 3 portions remaining/i
    );

    const c2 = reservePortions(claimerAsha, "lst-seed-biryani", 3);
    expect(c2.quantity).toBe(3);

    const cancelled = cancelClaim(claimerAarav, c1.id);
    expect(cancelled.status).toBe("cancelled");

    const listing = getPublicFeed().find((l) => l.id === "lst-seed-biryani")!;
    expect(listing.available_quantity).toBe(7);
  });

  it("filters allergens safely (TC-030) and supports listing patch rules", () => {
    // Excluding cashews must also exclude 'unknown' allergen listings (Chicken Pulao)
    const safeFeed = getPublicFeed({ exclude_allergen: "cashews" });
    expect(safeFeed.some((l) => l.id === "lst-seed-biryani")).toBe(false);
    expect(safeFeed.some((l) => l.id === "lst-seed-curry")).toBe(false);
    expect(safeFeed.some((l) => l.id === "lst-seed-sandwiches")).toBe(true);

    // Address change resets location confirmation when no open claims exist
    const edited = updateListing(donorKes, "lst-seed-biryani", {
      pickup_address: "KES Annex Gate 3",
    });
    expect(edited.status).toBe("pending_confirmation");
    expect(edited.location_confirmed_at).toBeNull();
  });

  it("enforces profile, verification, report, admin authorization, CSRF origin, and rate limit rules", () => {
    const updatedProfile = updateOwnProfile(claimerAarav, {
      name: "Aarav M.",
      organisation_name: "Campus Rescue",
      contact_phone: "+91 9800000000",
    });
    expect(updatedProfile.name).toBe("Aarav M.");
    expect(updatedProfile.role).toBe("claimer");

    const verReq = submitVerification(donorKes, {
      verification_type: "organisation",
      details: { reg: "KES-123" },
    });
    expect(verReq.status).toBe("pending");

    // Non-admin cannot review verification
    expect(() =>
      reviewVerification(claimerAarav, verReq.id, { status: "approved" })
    ).toThrow(/Admin access required/i);

    const approved = reviewVerification(testAdmin, verReq.id, {
      status: "approved",
    });
    expect(approved.status).toBe("approved");

    const rep = createReport(claimerAarav, {
      listing_id: "lst-seed-biryani",
      reason: "Counter was closed early",
    });
    const resolved = resolveReport(testAdmin, rep.id, { status: "resolved" });
    expect(resolved.status).toBe("resolved");

    const logs = listAuditLogs(testAdmin, 20);
    expect(logs.length).toBeGreaterThan(0);

    // Origin CSRF check rejects cross-origin mutation
    const evilReq = new Request("http://localhost:3000/api/claims", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "localhost:3000",
      },
    });
    expect(() => assertSameOrigin(evilReq)).toThrow(/Cross-origin/i);

    // Rate limit rejects excess requests
    checkRateLimit("test-bucket", 2, 60_000);
    checkRateLimit("test-bucket", 2, 60_000);
    expect(() => checkRateLimit("test-bucket", 2, 60_000)).toThrow(
      /Too many requests/i
    );
  });
});
