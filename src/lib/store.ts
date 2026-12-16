import fs from "node:fs";
import path from "node:path";
import type { DemoAccount, Listing, StoreState } from "@/types/domain";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "demo-donor-kes",
    name: "KES College Canteen",
    role: "donor",
    organisation_name: "KES Shroff College Campus",
    verification_status: "demo_unverified",
    is_demo: true,
    badge_label: "Demo Donor Account",
  },
  {
    id: "demo-donor-spice",
    name: "Spice Route Kitchen",
    role: "donor",
    organisation_name: "Spice Route Hospitality",
    verification_status: "demo_unverified",
    is_demo: true,
    badge_label: "Demo Donor Account",
  },
  {
    id: "demo-claimer-aarav",
    name: "Aarav Mehta",
    role: "claimer",
    organisation_name: "Campus Student Volunteers",
    verification_status: "demo_unverified",
    is_demo: true,
    badge_label: "Demo Claimer Account",
  },
  {
    id: "demo-claimer-asha",
    name: "Asha Community Kitchen",
    role: "claimer",
    organisation_name: "Asha Welfare NGO",
    verification_status: "demo_unverified",
    is_demo: true,
    badge_label: "Demo Claimer Account",
  },
];

export function findDemoAccount(id: string | undefined | null): DemoAccount | null {
  if (!id) return null;
  return DEMO_ACCOUNTS.find((a) => a.id === id) ?? null;
}

function futureIso(hoursFromNow: number): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

function pastIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

function buildSeedState(): StoreState {
  const now = new Date().toISOString();
  const seededListings: Listing[] = [
    {
      id: "lst-seed-biryani",
      donor_id: "demo-donor-kes",
      donor_name: "KES College Canteen",
      donor_organisation: "KES Shroff College Campus (Sample Demo Data)",
      donor_verification_status: "demo_unverified",
      food_name: "Steamed Vegetable Biryani",
      unit: "portions",
      total_quantity: 10,
      available_quantity: 10,
      food_type: "vegetarian",
      allergens: ["dairy (ghee)", "cashews"],
      allergen_status: "known",
      pickup_address: "KES College Main Canteen, Ground Floor Counter 2, Kandivali West",
      area_label: "Kandivali West (Sample)",
      latitude: null,
      longitude: null,
      location_verification_mode: "manual_text_confirmed",
      location_confirmed_at: now,
      collection_deadline: futureIso(2.5),
      food_expiry: futureIso(4),
      notes: "Prepared for afternoon fest; packed in food-grade foil trays. Bring carry bags if taking 5+ portions.",
      donor_confirmed_at: now,
      status: "active",
      created_at: pastIso(0.5),
      updated_at: now,
    },
    {
      id: "lst-seed-sandwiches",
      donor_id: "demo-donor-spice",
      donor_name: "Spice Route Kitchen",
      donor_organisation: "Spice Route Hospitality (Sample Demo Data)",
      donor_verification_status: "demo_unverified",
      food_name: "Assorted Grilled Veg Sandwiches & Fruit Cups",
      unit: "boxes",
      total_quantity: 24,
      available_quantity: 18,
      food_type: "vegan",
      allergens: [],
      allergen_status: "confirmed_none",
      pickup_address: "Spice Route Side Dispatch Gate, Link Road, Malad West",
      area_label: "Malad West (Sample)",
      latitude: null,
      longitude: null,
      location_verification_mode: "manual_text_confirmed",
      location_confirmed_at: now,
      collection_deadline: futureIso(3.5),
      food_expiry: futureIso(5),
      notes: "Freshly boxed after corporate lunch briefing; dairy-free whole-wheat bread.",
      donor_confirmed_at: now,
      status: "active",
      created_at: pastIso(1),
      updated_at: now,
    },
    {
      id: "lst-seed-curry",
      donor_id: "demo-donor-spice",
      donor_name: "Spice Route Kitchen",
      donor_organisation: "Spice Route Hospitality (Sample Demo Data)",
      donor_verification_status: "demo_unverified",
      food_name: "Chicken Pulao & Raita Combos",
      unit: "packs",
      total_quantity: 15,
      available_quantity: 15,
      food_type: "non_vegetarian",
      allergens: [],
      allergen_status: "unknown",
      pickup_address: "Spice Route Side Dispatch Gate, Link Road, Malad West",
      area_label: "Malad West (Sample)",
      latitude: null,
      longitude: null,
      location_verification_mode: "manual_text_confirmed",
      location_confirmed_at: now,
      collection_deadline: futureIso(2),
      food_expiry: null,
      notes: "Hot sealed meal packs; allergen trace status unconfirmed by kitchen.",
      donor_confirmed_at: now,
      status: "active",
      created_at: pastIso(0.25),
      updated_at: now,
    },
  ];

  const seededClaims = [
    {
      id: "clm-seed-collected",
      listing_id: "lst-seed-sandwiches",
      claimer_id: "demo-claimer-asha",
      claimer_name: "Asha Community Kitchen",
      claimer_organisation: "Asha Welfare NGO",
      quantity: 6,
      status: "collected" as const,
      handover_confirmed_at: pastIso(0.2),
      receipt_confirmed_at: pastIso(0.15),
      created_at: pastIso(0.8),
      updated_at: pastIso(0.15),
    },
  ];

  return {
    listings: seededListings,
    claims: seededClaims,
    pickup_tokens: [],
    audit_logs: [
      {
        id: "aud-seed-1",
        actor_id: "demo-donor-spice",
        action: "claim.collected",
        entity_type: "claim",
        entity_id: "clm-seed-collected",
        metadata: { quantity: 6, note: "Seeded sample completed collection" },
        created_at: pastIso(0.15),
      },
    ],
    verifications: [],
    reports: [],
    idempotency_keys: [],
    profile_overrides: {},
  };
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "feeding-hand.json");

declare global {
  // eslint-disable-next-line no-var
  var __fhStore: StoreState | undefined;
}

function loadFromDisk(): StoreState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      if (
        parsed &&
        Array.isArray(parsed.listings) &&
        Array.isArray(parsed.claims) &&
        Array.isArray(parsed.pickup_tokens) &&
        Array.isArray(parsed.audit_logs)
      ) {
        return {
          listings: parsed.listings,
          claims: parsed.claims,
          pickup_tokens: parsed.pickup_tokens,
          audit_logs: parsed.audit_logs,
          verifications: Array.isArray(parsed.verifications) ? parsed.verifications : [],
          reports: Array.isArray(parsed.reports) ? parsed.reports : [],
          idempotency_keys: Array.isArray(parsed.idempotency_keys) ? parsed.idempotency_keys : [],
          profile_overrides: parsed.profile_overrides ?? {},
        };
      }
    }
  } catch (err) {
    console.warn("[FeedingHand] Failed to read store file, reseeding:", err);
  }
  const seed = buildSeedState();
  saveToDisk(seed);
  return seed;
}

function saveToDisk(state: StoreState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf-8");
  fs.renameSync(tmpFile, DATA_FILE);
}

export function getStore(): StoreState {
  if (!globalThis.__fhStore) {
    globalThis.__fhStore = loadFromDisk();
  }
  return globalThis.__fhStore;
}

export function mutateStore<T>(fn: (state: StoreState) => T): T {
  const store = getStore();
  const result = fn(store);
  saveToDisk(store);
  return result;
}

export function resetDemoStore(): StoreState {
  const seed = buildSeedState();
  globalThis.__fhStore = seed;
  saveToDisk(seed);
  return seed;
}

export function expireDueRecords(state: StoreState): void {
  const nowMs = Date.now();
  for (const listing of state.listings) {
    if (listing.status === "active" || listing.status === "full" || listing.status === "pending_confirmation") {
      const deadlinePassed = Date.parse(listing.collection_deadline) <= nowMs;
      const expiryPassed = listing.food_expiry ? Date.parse(listing.food_expiry) <= nowMs : false;
      if (deadlinePassed || expiryPassed) {
        listing.status = "expired";
        listing.updated_at = new Date(nowMs).toISOString();
        for (const claim of state.claims) {
          if (claim.listing_id === listing.id && claim.status === "reserved") {
            claim.status = "expired";
            claim.updated_at = new Date(nowMs).toISOString();
            for (const tok of state.pickup_tokens) {
              if (tok.claim_id === claim.id && !tok.used_at && !tok.revoked_at) {
                tok.revoked_at = new Date(nowMs).toISOString();
              }
            }
          }
        }
      }
    }
  }
}
