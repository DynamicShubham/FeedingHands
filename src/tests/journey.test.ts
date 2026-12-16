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
  getListingById,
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

  it("blocks publishing until location is confirmed, hides exact address until reserved (D-010), and completes QR dual-confirmation", async () => {
    const futureDeadline = new Date(Date.now() + 3 * 3600_000).toISOString();
    const futureExpiry = new Date(Date.now() + 5 * 3600_000).toISOString();

    const parsed = ListingInputSchema.parse({
      food_name: "40 Vegetarian Thalis",
      total_quantity: 40,
      unit: "thalis",
      food_type: "vegetarian",
      allergen_status: "unknown",
      allergens: [],
      pickup_address: "KES College Canteen, Ground Floor, Kandivali West",
      collection_deadline: futureDeadline,
      food_expiry: futureExpiry,
      donor_confirmed: true,
    });

    const draft = await createListing(donorKes, parsed);
    expect(draft.status).toBe("pending_confirmation");

    await expect(publishListing(donorKes, draft.id)).rejects.toThrow(
      /location confirmation is required/i
    );

    await expect(
      confirmListingLocation(donorSpice, draft.id, {
        pickup_address: "Hijacked address",
        mode: "manual_text_confirmed",
      })
    ).rejects.toThrow(/own listings/i);

    const locConfirmed = await confirmListingLocation(donorKes, draft.id, {
      pickup_address: "KES College Canteen, Ground Floor, Kandivali West",
      mode: "manual_text_confirmed",
    });
    expect(locConfirmed.location_confirmed_at).not.toBeNull();

    const published = await publishListing(donorKes, draft.id);
    expect(published.status).toBe("active");

    const feed = await getPublicFeed(undefined, claimerAarav);
    const feedItem = feed.find((l) => l.id === published.id)!;
    expect(feedItem).toBeDefined();
    // D-010: exact address hidden before reservation
    expect(feedItem.pickup_address).not.toContain("Ground Floor");

    const detailBefore = await getListingById(published.id, claimerAarav);
    expect(detailBefore.pickup_address).not.toContain("Ground Floor");

    const claim = await reservePortions(claimerAarav, published.id, 5);
    expect(claim.status).toBe("reserved");

    // D-010: exact address revealed after reservation
    const detailAfter = await getListingById(published.id, claimerAarav);
    expect(detailAfter.pickup_address).toContain("Ground Floor");

    const afterReserve = (await getPublicFeed()).find(
      (l) => l.id === published.id
    )!;
    expect(afterReserve.available_quantity).toBe(35);

    const issued = await issuePickupToken(claimerAarav, claim.id);
    expect(issued.qr_payload).toMatch(new RegExp(`^fh1\\.${claim.id}\\.`));

    await expect(
      verifyPickupCode(donorSpice, issued.qr_payload)
    ).rejects.toThrow(/different donor/i);

    await expect(
      verifyPickupCode(donorKes, `fh1.${claim.id}.wrongtoken`)
    ).rejects.toThrow(/Invalid pickup credential/i);

    const verified = await verifyPickupCode(donorKes, issued.qr_payload);
    expect(verified.claim.status).toBe("pickup_pending");

    await expect(
      verifyPickupCode(donorKes, issued.qr_payload)
    ).rejects.toThrow(/already been used/i);

    const afterHandover = await confirmClaimParticipant(donorKes, claim.id);
    expect(afterHandover.status).toBe("pickup_pending");

    const completed = await confirmClaimParticipant(claimerAarav, claim.id);
    expect(completed.status).toBe("collected");

    const impact = await getPlatformImpactStats();
    expect(impact.portions_collected).toBeGreaterThanOrEqual(5);
  });

  it("prevents overselling, supports Idempotency-Key, and restores stock on cancellation", async () => {
    const c1 = await reservePortions(claimerAarav, "lst-seed-biryani", 7, {
      idempotencyKey: "idem-1",
      requestHash: "hash-a",
    });
    expect(c1.quantity).toBe(7);

    const c1Retry = await reservePortions(claimerAarav, "lst-seed-biryani", 7, {
      idempotencyKey: "idem-1",
      requestHash: "hash-a",
    });
    expect(c1Retry.id).toBe(c1.id);

    await expect(
      reservePortions(claimerAarav, "lst-seed-biryani", 2, {
        idempotencyKey: "idem-1",
        requestHash: "hash-b",
      })
    ).rejects.toThrow(/Idempotency-Key/i);

    await expect(
      reservePortions(claimerAsha, "lst-seed-biryani", 7)
    ).rejects.toThrow(/Only 3 portions remaining/i);

    const c2 = await reservePortions(claimerAsha, "lst-seed-biryani", 3);
    expect(c2.quantity).toBe(3);

    const cancelled = await cancelClaim(claimerAarav, c1.id);
    expect(cancelled.status).toBe("cancelled");

    const listing = (await getPublicFeed()).find(
      (l) => l.id === "lst-seed-biryani"
    )!;
    expect(listing.available_quantity).toBe(7);
  });

  it("filters allergens safely (TC-030) and supports listing patch rules", async () => {
    const safeFeed = await getPublicFeed({ exclude_allergen: "cashews" });
    expect(safeFeed.some((l) => l.id === "lst-seed-biryani")).toBe(false);
    expect(safeFeed.some((l) => l.id === "lst-seed-curry")).toBe(false);
    expect(safeFeed.some((l) => l.id === "lst-seed-sandwiches")).toBe(true);

    const edited = await updateListing(donorKes, "lst-seed-biryani", {
      pickup_address: "KES Annex Gate 3",
    });
    expect(edited.status).toBe("pending_confirmation");
    expect(edited.location_confirmed_at).toBeNull();
  });

  it("enforces profile, verification, report, admin authorization, CSRF origin, and rate limit rules", async () => {
    const updatedProfile = await updateOwnProfile(claimerAarav, {
      name: "Aarav M.",
      organisation_name: "Campus Rescue",
      contact_phone: "+91 9800000000",
    });
    expect(updatedProfile.name).toBe("Aarav M.");
    expect(updatedProfile.role).toBe("claimer");

    const verReq = await submitVerification(donorKes, {
      verification_type: "organisation",
      details: { reg: "KES-123" },
    });
    expect(verReq.status).toBe("pending");

    await expect(
      reviewVerification(claimerAarav, verReq.id, { status: "approved" })
    ).rejects.toThrow(/Admin access required/i);

    const approved = await reviewVerification(testAdmin, verReq.id, {
      status: "approved",
    });
    expect(approved.status).toBe("approved");

    const rep = await createReport(claimerAarav, {
      listing_id: "lst-seed-biryani",
      reason: "Counter was closed early",
    });
    const resolved = await resolveReport(testAdmin, rep.id, {
      status: "resolved",
    });
    expect(resolved.status).toBe("resolved");

    const logs = await listAuditLogs(testAdmin, 20);
    expect(logs.length).toBeGreaterThan(0);

    const evilReq = new Request("http://localhost:3000/api/claims", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "localhost:3000",
      },
    });
    expect(() => assertSameOrigin(evilReq)).toThrow(/Cross-origin/i);

    checkRateLimit("test-bucket", 2, 60_000);
    checkRateLimit("test-bucket", 2, 60_000);
    expect(() => checkRateLimit("test-bucket", 2, 60_000)).toThrow(
      /Too many requests/i
    );
  });
});
