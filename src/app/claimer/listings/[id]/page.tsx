"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  TicketCheck,
  Utensils,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { RoleGuardBanner } from "@/components/RoleGuardBanner";
import {
  AllergenBadge,
  DemoBadge,
  FoodTypeBadge,
  ListingStatusBadge,
} from "@/components/StatusBadges";
import { ClayButton, ClayCard } from "@/components/ui/Clay";
import { formatDateTime, formatTimeRemaining } from "@/lib/format";
import type { Claim, Listing } from "@/types/domain";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const { account, loading: sessionLoading } = useDemoSession();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : String(Date.now())
  );
  const [reserving, setReserving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reservedClaim, setReservedClaim] = useState<Claim | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  const loadListing = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/listings/${params.id}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success) {
        setListing(json.data.listing);
      } else {
        setErrorMsg(json.error?.message || "Listing not found.");
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadListing();
  }, [loadListing]);

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setErrorMsg(null);
    setReserving(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          listing_id: listing.id,
          quantity,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Reservation failed.");
        setIdempotencyKey(crypto.randomUUID());
        await loadListing();
        return;
      }
      setReservedClaim(json.data.claim);
      setIdempotencyKey(crypto.randomUUID());
      await loadListing();
    } finally {
      setReserving(false);
    }
  };

  const handleReportListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listing_id: listing.id,
        reason: reportReason,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setReportMsg("Report submitted to admins.");
      setReportOpen(false);
      setReportReason("");
    }
  };

  if (sessionLoading || loading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading listing details...
      </div>
    );
  }

  if (!account || account.role !== "claimer") {
    return <RoleGuardBanner requiredRole="claimer" />;
  }

  if (!listing) {
    return (
      <ClayCard className="mx-auto max-w-xl border border-red-200 bg-red-50 p-6 text-sm text-[#B91C1C]">
        {errorMsg || "Donation listing could not be found."}
      </ClayCard>
    );
  }

  const canReserve =
    listing.status === "active" && listing.available_quantity > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <Link
        href="/claimer"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#475569] hover:text-[#3B1AF5]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Food Feed
      </Link>

      <ClayCard className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF3FF] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#3B1AF5]">
                <Utensils className="h-3.5 w-3.5" />
                {listing.donor_name}
              </span>
              <DemoBadge label="Simulated Donor" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#141B29]">
              {listing.food_name}
            </h1>
            <p className="text-xs text-[#475569]">
              {listing.donor_organisation}
            </p>
          </div>

          <ListingStatusBadge status={listing.status} />
        </div>

        <div className="flex flex-wrap gap-2">
          <FoodTypeBadge type={listing.food_type} />
          <AllergenBadge
            status={listing.allergen_status}
            allergens={listing.allergens}
          />
        </div>

        <div className="grid gap-4 rounded-2xl border border-[#DBE3F4] bg-[#F4F6FF] p-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-bold text-[#475569]">
              Portions Remaining
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-[#166534]">
              {listing.available_quantity} {listing.unit}
              <span className="ml-1 text-xs font-medium text-[#475569]">
                (of {listing.total_quantity})
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-[#475569]">
              Collection Deadline
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 font-bold text-[#B45309]">
              <Clock className="h-4 w-4" />
              {formatDateTime(listing.collection_deadline)} (
              {formatTimeRemaining(listing.collection_deadline)})
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-bold text-[#475569]">
              Pickup Location (
              {listing.location_verification_mode === "geocoded"
                ? "Geocoded"
                : "Donor-confirmed text"}
              )
            </p>
            <p className="mt-0.5 flex items-start gap-1.5 font-bold text-[#141B29]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3B1AF5]" />
              <span>{listing.pickup_address}</span>
            </p>
          </div>
          {listing.food_expiry && (
            <div>
              <p className="text-xs font-bold text-[#475569]">
                Donor-Stated Food Expiry
              </p>
              <p className="mt-0.5 font-bold text-[#141B29]">
                {formatDateTime(listing.food_expiry)}
              </p>
            </div>
          )}
          {listing.notes && (
            <div className="sm:col-span-2">
              <p className="text-xs font-bold text-[#475569]">Notes</p>
              <p className="mt-0.5 text-[#141B29]">{listing.notes}</p>
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-[#B91C1C]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {reservedClaim && (
          <div className="rounded-2xl border-2 border-[#3B1AF5] bg-[#EEF3FF] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#3B1AF5]">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="text-lg font-extrabold">Reservation Confirmed!</h2>
            </div>
            <p className="text-sm text-[#141B29]">
              You reserved{" "}
              <strong>
                {reservedClaim.quantity} {listing.unit}
              </strong>{" "}
              of {listing.food_name}. Open your reservation to display your
              pickup QR code at the counter.
            </p>
            <Link
              href={`/claimer/claims?highlight=${reservedClaim.id}`}
              className="fh-clay-btn-primary inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 text-sm font-bold"
            >
              <TicketCheck className="h-4 w-4" />
              Open Pickup QR Code
            </Link>
          </div>
        )}

        {canReserve ? (
          <form
            onSubmit={handleReserve}
            className="rounded-2xl border border-[#DBE3F4] bg-[#F4F6FF]/60 p-4 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="reserve-qty-input"
                  className="block text-sm font-extrabold text-[#141B29]"
                >
                  Select Quantity to Reserve ({listing.unit})
                </label>
                <p className="text-xs text-[#475569]">
                  Up to {listing.available_quantity} {listing.unit} remaining.
                  Atomic server check prevents overselling.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="fh-clay-btn-secondary inline-flex h-10 w-10 items-center justify-center border border-[#DBE3F4]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="reserve-qty-input"
                  type="number"
                  min={1}
                  max={listing.available_quantity}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                  className="h-10 w-20 rounded-xl border border-[#DBE3F4] bg-white text-center font-extrabold text-[#141B29]"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(listing.available_quantity, q + 1)
                    )
                  }
                  className="fh-clay-btn-secondary inline-flex h-10 w-10 items-center justify-center border border-[#DBE3F4]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <ClayButton
              type="submit"
              variant="primary"
              disabled={reserving}
              className="w-full"
            >
              {reserving
                ? "Reserving..."
                : `Reserve ${quantity} ${listing.unit}`}
            </ClayButton>
          </form>
        ) : (
          <div className="rounded-xl border border-[#DBE3F4] bg-[#F4F6FF] p-4 text-sm font-bold text-[#475569]">
            This donation currently has 0 available portions or is no longer
            active.
          </div>
        )}

        <div className="border-t border-[#EEF3FF] pt-3">
          {reportMsg && (
            <p className="mb-2 text-xs font-bold text-[#166534]">{reportMsg}</p>
          )}
          {!reportOpen ? (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="text-xs font-bold text-[#475569] hover:text-[#B45309] hover:underline"
            >
              Report a problem with this listing
            </button>
          ) : (
            <form onSubmit={handleReportListing} className="space-y-2">
              <textarea
                required
                minLength={5}
                rows={2}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe the concern..."
                className="w-full rounded-xl border border-[#DBE3F4] p-2.5 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#B45309] px-3 py-1.5 text-xs font-bold text-white"
                >
                  Submit Report
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg border border-[#DBE3F4] px-3 py-1.5 text-xs font-bold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </ClayCard>
    </div>
  );
}
