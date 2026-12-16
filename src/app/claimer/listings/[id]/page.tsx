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
import { formatDateTime, formatTimeRemaining } from "@/lib/format";
import type { Claim, Listing } from "@/types/domain";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const { account, loading: sessionLoading } = useDemoSession();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [reserving, setReserving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reservedClaim, setReservedClaim] = useState<Claim | null>(null);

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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listing_id: listing.id,
          quantity,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Reservation failed.");
        await loadListing();
        return;
      }
      setReservedClaim(json.data.claim);
      await loadListing();
    } finally {
      setReserving(false);
    }
  };

  if (sessionLoading || loading) {
    return (
      <div className="py-12 text-center text-sm text-[#57534E]">
        Loading listing details...
      </div>
    );
  }

  if (!account || account.role !== "claimer") {
    return <RoleGuardBanner requiredRole="claimer" />;
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#B91C1C]">
        {errorMsg || "Donation listing could not be found."}
      </div>
    );
  }

  const canReserve =
    listing.status === "active" && listing.available_quantity > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <Link
        href="/claimer"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Food Feed
      </Link>

      <div className="rounded-2xl border border-[#D6D3D1] bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                <Utensils className="h-3.5 w-3.5" />
                {listing.donor_name}
              </span>
              <DemoBadge label="Simulated Donor" />
            </div>
            <h1 className="text-2xl font-bold text-[#1C1917]">
              {listing.food_name}
            </h1>
            <p className="text-xs text-[#57534E]">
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

        <div className="grid gap-4 rounded-xl border border-stone-200 bg-[#FAFAF7] p-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-medium text-[#57534E]">
              Portions Remaining
            </p>
            <p className="mt-0.5 text-xl font-bold text-[#166534]">
              {listing.available_quantity} {listing.unit}
              <span className="ml-1 text-xs font-normal text-[#57534E]">
                (of {listing.total_quantity})
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#57534E]">
              Collection Deadline
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-[#B45309]">
              <Clock className="h-4 w-4" />
              {formatDateTime(listing.collection_deadline)} (
              {formatTimeRemaining(listing.collection_deadline)})
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-medium text-[#57534E]">
              Pickup Location (
              {listing.location_verification_mode === "geocoded"
                ? "Geocoded"
                : "Donor-confirmed text"}
              )
            </p>
            <p className="mt-0.5 flex items-start gap-1.5 font-medium text-[#1C1917]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
              <span>{listing.pickup_address}</span>
            </p>
          </div>
          {listing.food_expiry && (
            <div>
              <p className="text-xs font-medium text-[#57534E]">
                Donor-Stated Food Expiry
              </p>
              <p className="mt-0.5 font-medium text-[#1C1917]">
                {formatDateTime(listing.food_expiry)}
              </p>
            </div>
          )}
          {listing.notes && (
            <div className="sm:col-span-2">
              <p className="text-xs font-medium text-[#57534E]">Notes</p>
              <p className="mt-0.5 text-[#1C1917]">{listing.notes}</p>
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-[#B91C1C]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {reservedClaim && (
          <div className="rounded-xl border-2 border-[#166534] bg-emerald-50/70 p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#166534]">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="text-lg font-bold">Reservation Confirmed!</h2>
            </div>
            <p className="text-sm text-[#1C1917]">
              You reserved{" "}
              <strong>
                {reservedClaim.quantity} {listing.unit}
              </strong>{" "}
              of {listing.food_name}. Open your reservation to display your
              pickup QR code at the counter.
            </p>
            <Link
              href={`/claimer/claims?highlight=${reservedClaim.id}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              <TicketCheck className="h-4 w-4" />
              Open Pickup QR Code
            </Link>
          </div>
        )}

        {/* Reservation Form */}
        {canReserve ? (
          <form
            onSubmit={handleReserve}
            className="rounded-xl border border-stone-200 bg-white p-4 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="reserve-qty-input"
                  className="block text-sm font-semibold text-[#1C1917]"
                >
                  Select Quantity to Reserve ({listing.unit})
                </label>
                <p className="text-xs text-[#57534E]">
                  Up to {listing.available_quantity} {listing.unit} remaining.
                  Atomic server check prevents overselling.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] text-[#1C1917] hover:bg-stone-100"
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
                  className="h-10 w-20 rounded-lg border border-[#D6D3D1] text-center font-bold text-[#1C1917]"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(listing.available_quantity, q + 1)
                    )
                  }
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] text-[#1C1917] hover:bg-stone-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={reserving}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#166534] px-6 py-3 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              {reserving
                ? "Reserving..."
                : `Reserve ${quantity} ${listing.unit}`}
            </button>
          </form>
        ) : (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm font-medium text-[#57534E]">
            This donation currently has 0 available portions or is no longer
            active.
          </div>
        )}
      </div>
    </div>
  );
}
