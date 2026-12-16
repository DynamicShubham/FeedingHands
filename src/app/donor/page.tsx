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
      <div className="py-12 text-center text-sm text-[#57534E]">
        Loading demo session...
      </div>
    );
  }

  if (!account || account.role !== "donor") {
    return <RoleGuardBanner requiredRole="donor" />;
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[#1C1917] sm:text-3xl">
              Donor Dashboard
            </h1>
            <DemoBadge label="Demo Donor (Unverified)" />
          </div>
          <p className="text-sm text-[#57534E]">
            Signed in as <strong>{account.name}</strong> (
            {account.organisation_name})
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/donor/verify"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D6D3D1] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] shadow-sm hover:bg-stone-50"
          >
            <QrCode className="h-4 w-4 text-[#166534]" />
            Verify Pickup Code
          </Link>
          <Link
            href="/donor/create"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#14532D]"
          >
            <PlusCircle className="h-4 w-4" />
            Create Donation
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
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
            tone: "text-[#1C1917]",
          },
          {
            label: "Active Listings",
            value: stats?.active_listings ?? 0,
            icon: Package,
            tone: "text-[#166534]",
          },
          {
            label: "Incoming Reservations",
            value: stats?.incoming_reservations ?? 0,
            icon: Clock,
            tone: "text-[#B45309]",
          },
          {
            label: "Collected Portions",
            value: stats?.portions_collected ?? 0,
            icon: CheckCircle2,
            tone: "text-[#166534]",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
                <span>{card.label}</span>
                <Icon className="h-4 w-4 text-[#57534E]" />
              </div>
              <p className={`mt-2 text-3xl font-bold ${card.tone}`}>
                {loading ? "—" : card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Incoming Reservations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1C1917]">
            Incoming Reservations & Pickups
          </h2>
          <Link
            href="/donor/verify"
            className="text-sm font-semibold text-[#166534] hover:underline"
          >
            Open QR Verification →
          </Link>
        </div>

        {claims.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6D3D1] bg-white p-6 text-center text-sm text-[#57534E]">
            No reservations on your listings yet. Once a claimer reserves
            portions, they appear here.
          </div>
        ) : (
          <div className="grid gap-3">
            {claims.map((claim) => (
              <div
                key={claim.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D6D3D1] bg-white p-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#1C1917]">
                      {claim.claimer_name}
                    </span>
                    <span className="text-xs text-[#57534E]">
                      ({claim.claimer_organisation})
                    </span>
                    <ClaimStatusBadge status={claim.status} />
                  </div>
                  <p className="text-sm text-[#57534E]">
                    Reserved{" "}
                    <strong className="text-[#1C1917]">
                      {claim.quantity} {claim.listing.unit}
                    </strong>{" "}
                    of {claim.listing.food_name} •{" "}
                    {formatDateTime(claim.created_at)}
                  </p>
                  {claim.status === "pickup_pending" && (
                    <p className="text-xs font-medium text-[#B45309]">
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
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#166534] px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-emerald-50"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Verify Code
                    </Link>
                  )}
                  {claim.status === "pickup_pending" &&
                    !claim.handover_confirmed_at && (
                      <button
                        type="button"
                        disabled={busyId === claim.id}
                        onClick={() => void handleConfirmHandover(claim.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm Handover
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Listings */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1C1917]">Your Food Listings</h2>
        {listings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D6D3D1] bg-white p-8 text-center">
            <p className="text-sm text-[#57534E]">
              You have not created any donations under this demo account yet.
            </p>
            <Link
              href="/donor/create"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              <PlusCircle className="h-4 w-4" />
              Create Your First Donation
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {listings.map((listing) => (
              <div
                key={listing.id}
                className="flex flex-col justify-between rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#1C1917]">
                        {listing.food_name}
                      </h3>
                      <p className="text-sm font-medium text-[#166534]">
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

                  <div className="space-y-1 text-xs text-[#57534E]">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        {listing.pickup_address}{" "}
                        {listing.location_confirmed_at ? (
                          <span className="font-medium text-[#166534]">
                            (
                            {listing.location_verification_mode === "geocoded"
                              ? "Geocoded & confirmed"
                              : "Text confirmed"}
                            )
                          </span>
                        ) : (
                          <span className="font-medium text-[#B45309]">
                            (Location unconfirmed)
                          </span>
                        )}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Collect by {formatDateTime(listing.collection_deadline)}{" "}
                        ({formatTimeRemaining(listing.collection_deadline)})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-stone-100 pt-3">
                  {listing.status === "pending_confirmation" &&
                    listing.location_confirmed_at && (
                      <button
                        type="button"
                        disabled={busyId === listing.id}
                        onClick={() => void handlePublishPending(listing.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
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
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#1C1917]">
          <Activity className="h-5 w-5 text-[#166534]" />
          Recent Activity
        </h2>
        <div className="rounded-xl border border-[#D6D3D1] bg-white p-4 shadow-sm">
          {!stats || stats.recent_activity.length === 0 ? (
            <p className="text-sm text-[#57534E]">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {stats.recent_activity.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <span className="font-medium text-[#1C1917]">
                    {ev.action.replace(".", " → ")}
                  </span>
                  <span className="text-xs text-[#57534E]">
                    {formatDateTime(ev.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
