"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  PlusCircle,
  QrCode,
  Trash2,
  Utensils,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { RoleGuardBanner } from "@/components/RoleGuardBanner";
import {
  AllergenBadge,
  ClaimStatusBadge,
  DemoBadge,
  FoodTypeBadge,
  ListingStatusBadge,
} from "@/components/StatusBadges";
import { ClayBanner, ClayCard } from "@/components/ui/Clay";
import { formatDateTime, formatTimeRemaining } from "@/lib/format";
import type { DonorDashboardStats } from "@/services/analytics";
import type { EnrichedClaim } from "@/services/claims";
import type { Listing } from "@/types/domain";

export default function DonorDashboardPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [stats, setStats] = useState<DonorDashboardStats | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [claims, setClaims] = useState<EnrichedClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!account || account.role !== "donor") return;
    setLoading(true);
    try {
      const [dashRes, listRes, claimsRes] = await Promise.all([
        fetch("/api/dashboard", { cache: "no-store" }),
        fetch("/api/listings?mine=true", { cache: "no-store" }),
        fetch("/api/claims", { cache: "no-store" }),
      ]);
      const [dashJson, listJson, claimsJson] = await Promise.all([
        dashRes.json(),
        listRes.json(),
        claimsRes.json(),
      ]);
      if (dashJson.success) setStats(dashJson.data.donor);
      if (listJson.success) setListings(listJson.data.listings);
      if (claimsJson.success) setClaims(claimsJson.data.claims);
    } finally {
      setLoading(false);
    }
  }, [account]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handlePublishPending = async (listingId: string) => {
    setBusyId(listingId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/publish`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setFeedback({ type: "error", text: json.error.message });
      } else {
        setFeedback({
          type: "success",
          text: "Donation published! Claimers can now discover and reserve portions.",
        });
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelListing = async (listingId: string) => {
    if (
      !window.confirm(
        "Cancel this listing? Any open reservations and pickup codes will be cancelled."
      )
    ) {
      return;
    }
    setBusyId(listingId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/cancel`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setFeedback({ type: "error", text: json.error.message });
      } else {
        setFeedback({
          type: "success",
          text: "Listing cancelled and open reservations released.",
        });
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmHandover = async (claimId: string) => {
    setBusyId(claimId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/claims/${claimId}/confirm`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setFeedback({ type: "error", text: json.error.message });
      } else {
        const updated = json.data.claim;
        setFeedback({
          type: "success",
          text:
            updated.status === "collected"
              ? "Both handover and receipt confirmed — collection complete!"
              : "Handover confirmed! Waiting for the claimer to confirm receipt.",
        });
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading demo session...
      </div>
    );
  }

  if (!account || account.role !== "donor") {
    return <RoleGuardBanner requiredRole="donor" />;
  }

  return (
    <div className="space-y-8 pb-12">
      <ClayBanner
        eyebrow="Donor Workspace"
        badge={<DemoBadge label={account.badge_label} />}
        title="Donor Dashboard"
        subtitle={`Signed in as ${account.name} (${account.organisation_name})`}
        actions={
          <>
            <Link
              href="/donor/verify"
              className="fh-clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-sm font-bold"
            >
              <QrCode className="h-4 w-4 text-[#3B1AF5]" />
              Verify Pickup Code
            </Link>
            <Link
              href="/donor/create"
              className="fh-clay-btn-primary inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-sm font-bold"
            >
              <PlusCircle className="h-4 w-4" />
              Create Donation
            </Link>
          </>
        }
      />

      {feedback && (
        <div
          role="status"
          className={`fh-clay-card border px-4 py-3 text-sm font-bold ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-[#166534]"
              : "border-red-300 bg-red-50 text-[#B91C1C]"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Portions Donated",
            value: stats?.portions_donated ?? 0,
            icon: Utensils,
            tone: "text-[#141B29]",
            chip: "bg-[#E0E7FF] text-[#3B1AF5]",
          },
          {
            label: "Active Listings",
            value: stats?.active_listings ?? 0,
            icon: Package,
            tone: "text-[#3B1AF5]",
            chip: "bg-[#22D3F8]/30 text-[#141B29]",
          },
          {
            label: "Incoming Reservations",
            value: stats?.incoming_reservations ?? 0,
            icon: Clock,
            tone: "text-[#B45309]",
            chip: "bg-amber-100 text-[#B45309]",
          },
          {
            label: "Collected Portions",
            value: stats?.portions_collected ?? 0,
            icon: CheckCircle2,
            tone: "text-[#166534]",
            chip: "bg-emerald-100 text-[#166534]",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <ClayCard key={card.label} className="p-5">
              <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
                <span>{card.label}</span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${card.chip}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={`mt-3 text-3xl font-extrabold ${card.tone}`}>
                {loading ? "—" : card.value}
              </p>
            </ClayCard>
          );
        })}
      </div>

      {/* Incoming Reservations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#141B29]">
            Incoming Reservations & Pickups
          </h2>
          <Link
            href="/donor/verify"
            className="text-sm font-bold text-[#3B1AF5] hover:underline"
          >
            Open QR Verification →
          </Link>
        </div>

        {claims.length === 0 ? (
          <ClayCard className="p-6 text-center text-sm text-[#475569]">
            No reservations on your listings yet. Once a claimer reserves
            portions, they appear here.
          </ClayCard>
        ) : (
          <div className="grid gap-3">
            {claims.map((claim) => (
              <ClayCard
                key={claim.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#141B29]">
                      {claim.claimer_name}
                    </span>
                    <span className="text-xs text-[#475569]">
                      ({claim.claimer_organisation})
                    </span>
                    <ClaimStatusBadge status={claim.status} />
                  </div>
                  <p className="text-sm text-[#475569]">
                    Reserved{" "}
                    <strong className="text-[#141B29]">
                      {claim.quantity} {claim.listing.unit}
                    </strong>{" "}
                    of {claim.listing.food_name} •{" "}
                    {formatDateTime(claim.created_at)}
                  </p>
                  {claim.status === "pickup_pending" && (
                    <p className="text-xs font-bold text-[#B45309]">
                      Handover:{" "}
                      {claim.handover_confirmed_at
                        ? "Confirmed by you"
                        : "Pending your confirmation"}{" "}
                      • Receipt:{" "}
                      {claim.receipt_confirmed_at
                        ? "Confirmed by claimer"
                        : "Waiting for claimer receipt"}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {claim.status === "reserved" && (
                    <Link
                      href="/donor/verify"
                      className="fh-clay-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 border border-[#DBE3F4] px-3.5 py-1.5 text-xs font-bold"
                    >
                      <QrCode className="h-3.5 w-3.5 text-[#3B1AF5]" />
                      Verify Code
                    </Link>
                  )}
                  {claim.status === "pickup_pending" &&
                    !claim.handover_confirmed_at && (
                      <button
                        type="button"
                        disabled={busyId === claim.id}
                        onClick={() => void handleConfirmHandover(claim.id)}
                        className="fh-clay-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 text-xs font-bold disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm Handover
                      </button>
                    )}
                </div>
              </ClayCard>
            ))}
          </div>
        )}
      </section>

      {/* My Listings */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#141B29]">
          Your Food Listings
        </h2>
        {listings.length === 0 ? (
          <ClayCard className="p-8 text-center">
            <p className="text-sm text-[#475569]">
              You have not created any donations under this account yet.
            </p>
            <Link
              href="/donor/create"
              className="fh-clay-btn-primary mt-4 inline-flex min-h-[44px] items-center gap-2 px-5 py-2 text-sm font-bold"
            >
              <PlusCircle className="h-4 w-4" />
              Create Your First Donation
            </Link>
          </ClayCard>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {listings.map((listing) => (
              <ClayCard
                key={listing.id}
                className="flex flex-col justify-between p-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#141B29]">
                        {listing.food_name}
                      </h3>
                      <p className="text-sm font-bold text-[#166534]">
                        {listing.available_quantity} / {listing.total_quantity}{" "}
                        {listing.unit} remaining
                      </p>
                    </div>
                    <ListingStatusBadge status={listing.status} />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <FoodTypeBadge type={listing.food_type} />
                    <AllergenBadge
                      status={listing.allergen_status}
                      allergens={listing.allergens}
                    />
                  </div>

                  <div className="space-y-1 text-xs text-[#475569]">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B1AF5]" />
                      <span>
                        {listing.pickup_address}{" "}
                        {listing.location_confirmed_at ? (
                          <span className="font-bold text-[#166534]">
                            (
                            {listing.location_verification_mode === "geocoded"
                              ? "Geocoded & confirmed"
                              : "Text confirmed"}
                            )
                          </span>
                        ) : (
                          <span className="font-bold text-[#B45309]">
                            (Location unconfirmed)
                          </span>
                        )}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                      <span>
                        Collect by {formatDateTime(listing.collection_deadline)}{" "}
                        ({formatTimeRemaining(listing.collection_deadline)})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#EEF3FF] pt-3">
                  {["draft", "pending_confirmation", "active"].includes(
                    listing.status
                  ) && (
                    <Link
                      href={`/donor/listings/${listing.id}/edit`}
                      className="fh-clay-btn-secondary inline-flex min-h-[38px] items-center border border-[#DBE3F4] px-3 py-1.5 text-xs font-bold"
                    >
                      Edit
                    </Link>
                  )}
                  {listing.status === "pending_confirmation" &&
                    listing.location_confirmed_at && (
                      <button
                        type="button"
                        disabled={busyId === listing.id}
                        onClick={() => void handlePublishPending(listing.id)}
                        className="fh-clay-btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
                      >
                        Publish Now
                      </button>
                    )}
                  {(listing.status === "active" ||
                    listing.status === "full" ||
                    listing.status === "pending_confirmation") && (
                    <button
                      type="button"
                      disabled={busyId === listing.id}
                      onClick={() => void handleCancelListing(listing.id)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </ClayCard>
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#141B29]">
          <Activity className="h-5 w-5 text-[#3B1AF5]" />
          Recent Activity
        </h2>
        <ClayCard className="p-5">
          {!stats || stats.recent_activity.length === 0 ? (
            <p className="text-sm text-[#475569]">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#EEF3FF] text-sm">
              {stats.recent_activity.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="font-bold text-[#141B29]">
                    {ev.action.replace(".", " → ")}
                  </span>
                  <span className="text-xs text-[#475569]">
                    {formatDateTime(ev.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ClayCard>
      </section>
    </div>
  );
}
