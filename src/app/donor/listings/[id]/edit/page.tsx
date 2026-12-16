"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { RoleGuardBanner } from "@/components/RoleGuardBanner";
import { ClayBanner, ClayButton, ClayCard } from "@/components/ui/Clay";
import { toLocalDateTimeInputValue } from "@/lib/format";
import type { AllergenStatus, FoodType, Listing } from "@/types/domain";

export default function EditListingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { account, loading: sessionLoading } = useDemoSession();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [foodName, setFoodName] = useState("");
  const [totalQty, setTotalQty] = useState("1");
  const [unit, setUnit] = useState("portions");
  const [foodType, setFoodType] = useState<FoodType>("unknown");
  const [allergenStatus, setAllergenStatus] =
    useState<AllergenStatus>("unknown");
  const [allergensText, setAllergensText] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [deadline, setDeadline] = useState("");
  const [expiry, setExpiry] = useState("");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/listings/${params.id}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Listing not found.");
        return;
      }
      const l: Listing = json.data.listing;
      setListing(l);
      setFoodName(l.food_name);
      setTotalQty(String(l.total_quantity));
      setUnit(l.unit);
      setFoodType(l.food_type);
      setAllergenStatus(l.allergen_status);
      setAllergensText(l.allergens.join(", "));
      setPickupAddress(l.pickup_address);
      setDeadline(toLocalDateTimeInputValue(new Date(l.collection_deadline)));
      setExpiry(
        l.food_expiry
          ? toLocalDateTimeInputValue(new Date(l.food_expiry))
          : ""
      );
      setNotes(l.notes || "");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const allergens =
        allergenStatus === "known"
          ? allergensText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

      const res = await fetch(`/api/listings/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          food_name: foodName,
          total_quantity: Number(totalQty),
          unit,
          food_type: foodType,
          allergen_status: allergenStatus,
          allergens,
          pickup_address: pickupAddress,
          collection_deadline: new Date(deadline).toISOString(),
          food_expiry: expiry ? new Date(expiry).toISOString() : null,
          notes: notes.trim() ? notes.trim() : null,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Failed to update listing.");
        return;
      }
      setListing(json.data.listing);
      setSavedMsg(
        json.data.listing.status === "pending_confirmation"
          ? "Changes saved. Because pickup address changed, confirm location and republish from Donor Dashboard."
          : "Listing updated successfully."
      );
      setTimeout(() => router.push("/donor"), 900);
    } finally {
      setSaving(false);
    }
  };

  if (sessionLoading || loading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading listing...
      </div>
    );
  }

  if (!account || account.role !== "donor") {
    return <RoleGuardBanner requiredRole="donor" />;
  }

  if (!listing) {
    return (
      <ClayCard className="mx-auto max-w-xl border border-red-200 bg-red-50 text-sm text-[#B91C1C]">
        {errorMsg || "Listing not found."}
      </ClayCard>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/60 px-3.5 py-2.5 text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none";

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <Link
        href="/donor"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#475569] hover:text-[#3B1AF5]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Donor Dashboard
      </Link>

      <ClayBanner
        eyebrow="Edit Listing"
        title={`Edit: ${listing.food_name}`}
        subtitle="Total quantity cannot drop below already-reserved portions. Changing the pickup address resets location confirmation."
      />

      {errorMsg && (
        <ClayCard className="flex items-start gap-2 border border-red-300 bg-red-50 p-4 text-sm font-bold text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </ClayCard>
      )}

      {savedMsg && (
        <ClayCard className="flex items-start gap-2 border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-[#166534]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </ClayCard>
      )}

      <form onSubmit={handleSave}>
        <ClayCard className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Food Name *
              </label>
              <input
                required
                type="text"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Total Quantity *
              </label>
              <input
                required
                type="number"
                min={Math.max(1, listing.total_quantity - listing.available_quantity)}
                max={10000}
                value={totalQty}
                onChange={(e) => setTotalQty(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Unit *
              </label>
              <input
                required
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Food Category *
              </label>
              <select
                value={foodType}
                onChange={(e) => setFoodType(e.target.value as FoodType)}
                className={inputCls}
              >
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="non_vegetarian">Non-Vegetarian</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Allergen Status *
              </label>
              <select
                value={allergenStatus}
                onChange={(e) =>
                  setAllergenStatus(e.target.value as AllergenStatus)
                }
                className={inputCls}
              >
                <option value="unknown">Unknown (Not confirmed)</option>
                <option value="known">Known allergens present</option>
                <option value="confirmed_none">Confirmed: No allergens</option>
              </select>
            </div>

            {allergenStatus === "known" && (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-bold text-[#141B29]">
                  Allergens (comma-separated) *
                </label>
                <input
                  required
                  type="text"
                  value={allergensText}
                  onChange={(e) => setAllergensText(e.target.value)}
                  className={inputCls}
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Pickup Address *
              </label>
              <input
                required
                type="text"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Collection Deadline *
              </label>
              <input
                required
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Food Expiry (optional)
              </label>
              <input
                type="datetime-local"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-bold text-[#141B29]">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Link
              href="/donor"
              className="fh-clay-btn-secondary inline-flex min-h-[46px] items-center border border-[#DBE3F4] px-5 py-2.5 text-sm font-bold"
            >
              Cancel
            </Link>
            <ClayButton type="submit" variant="primary" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </ClayButton>
          </div>
        </ClayCard>
      </form>
    </div>
  );
}
