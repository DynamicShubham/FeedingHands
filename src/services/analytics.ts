import { expireDueRecords, getStore, mutateStore } from "@/lib/store";
import type { AuditEvent, DemoAccount } from "@/types/domain";

export interface PlatformImpactStats {
  portions_donated: number;
  portions_reserved: number;
  portions_collected: number;
  active_donations: number;
  completed_collections: number;
}

export interface DonorDashboardStats {
  portions_donated: number;
  active_listings: number;
  incoming_reservations: number;
  portions_collected: number;
  recent_activity: AuditEvent[];
}

export function getPlatformImpactStats(): PlatformImpactStats {
  mutateStore((s) => expireDueRecords(s));
  const store = getStore();

  const publishedListings = store.listings.filter(
    (l) => l.status !== "draft" && l.status !== "pending_confirmation" && l.status !== "cancelled"
  );

  const portions_donated = publishedListings.reduce(
    (sum, l) => sum + l.total_quantity,
    0
  );
  const portions_reserved = store.claims
    .filter((c) => c.status === "reserved" || c.status === "pickup_pending")
    .reduce((sum, c) => sum + c.quantity, 0);
  const collectedClaims = store.claims.filter((c) => c.status === "collected");
  const portions_collected = collectedClaims.reduce(
    (sum, c) => sum + c.quantity,
    0
  );
  const active_donations = store.listings.filter(
    (l) => l.status === "active" && l.available_quantity > 0
  ).length;

  return {
    portions_donated,
    portions_reserved,
    portions_collected,
    active_donations,
    completed_collections: collectedClaims.length,
  };
}

export function getDonorDashboardStats(donor: DemoAccount): DonorDashboardStats {
  mutateStore((s) => expireDueRecords(s));
  const store = getStore();

  const myListings = store.listings.filter((l) => l.donor_id === donor.id);
  const myListingIds = new Set(myListings.map((l) => l.id));

  const portions_donated = myListings
    .filter((l) => l.status !== "draft" && l.status !== "pending_confirmation" && l.status !== "cancelled")
    .reduce((sum, l) => sum + l.total_quantity, 0);

  const active_listings = myListings.filter(
    (l) => l.status === "active" || l.status === "full"
  ).length;

  const myClaims = store.claims.filter((c) => myListingIds.has(c.listing_id));
  const incoming_reservations = myClaims.filter(
    (c) => c.status === "reserved" || c.status === "pickup_pending"
  ).length;
  const portions_collected = myClaims
    .filter((c) => c.status === "collected")
    .reduce((sum, c) => sum + c.quantity, 0);

  const recent_activity = store.audit_logs
    .filter(
      (a) =>
        a.actor_id === donor.id ||
        myListingIds.has(a.entity_id) ||
        myClaims.some((c) => c.id === a.entity_id)
    )
    .slice(0, 12);

  return {
    portions_donated,
    active_listings,
    incoming_reservations,
    portions_collected,
    recent_activity,
  };
}
