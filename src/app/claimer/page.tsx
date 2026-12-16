"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Filter,
  MapPin,
  Search,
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
import type { FoodType, Listing } from "@/types/domain";

export default function ClaimerFeedPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [foodType, setFoodType] = useState<FoodType | "all">("all");
  const [excludeAllergen, setExcludeAllergen] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [excludeUnknownAllergens, setExcludeUnknownAllergens] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (foodType !== "all") params.set("food_type", foodType);
      params.set("only_available", String(onlyAvailable));
      if (excludeUnknownAllergens) {
        params.set("exclude_unknown_allergens", "true");
      }
      if (excludeAllergen.trim()) {
        params.set("exclude_allergen", excludeAllergen.trim());
      }
      if (query.trim()) params.set("q", query.trim());

      const res = await fetch(`/api/listings?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success) setListings(json.data.listings);
    } finally {
      setLoading(false);
    }
  }, [foodType, onlyAvailable, excludeUnknownAllergens, excludeAllergen, query]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#57534E]">
        Loading demo session...
      </div>
    );
  }

  if (!account || account.role !== "claimer") {
    return <RoleGuardBanner requiredRole="claimer" />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[#1C1917] sm:text-3xl">
              Available Surplus Food
            </h1>
            <DemoBadge label="Demo Claimer" />
          </div>
          <p className="text-sm text-[#57534E]">
            Browsing as <strong>{account.name}</strong> (
            {account.organisation_name}) • Sorted by soonest pickup cutoff
          </p>
        </div>

        <Link
          href="/claimer/claims"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#166534] bg-white px-4 py-2 text-sm font-semibold text-[#166534] hover:bg-emerald-50"
        >
          <TicketCheck className="h-4 w-4" />
          My Reservations & QR Codes
        </Link>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[#D6D3D1] bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#57534E]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search food, canteen, or area..."
              className="w-full rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] py-2 pl-9 pr-3 text-sm text-[#1C1917] focus:border-[#166534] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#57534E]" />
            <select
              aria-label="Filter by diet category"
              value={foodType}
              onChange={(e) => setFoodType(e.target.value as FoodType | "all")}
              className="rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] px-3 py-2 text-sm font-medium text-[#1C1917] focus:border-[#166534] focus:outline-none"
            >
              <option value="all">All Categories</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
            </select>
          </div>

          <input
            type="text"
            aria-label="Exclude allergen"
            value={excludeAllergen}
            onChange={(e) => setExcludeAllergen(e.target.value)}
            placeholder="Exclude allergen (e.g. peanuts)"
            className="w-full rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] px-3 py-2 text-sm text-[#1C1917] focus:border-[#166534] focus:outline-none sm:w-56"
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#57534E]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-[#D6D3D1] text-[#166534]"
            />
            Show only listings with available portions
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={excludeUnknownAllergens}
              onChange={(e) => setExcludeUnknownAllergens(e.target.checked)}
              className="h-4 w-4 rounded border-[#D6D3D1] text-[#166534]"
            />
            Hide listings with unconfirmed allergens
          </label>
        </div>
      </div>

      {/* Feed Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl border border-stone-200 bg-white p-5"
            />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D6D3D1] bg-white p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[#1C1917]">
            No matching surplus food available right now
          </p>
          <p className="text-sm text-[#57534E]">
            Try clearing your filters or switch to Demo Donor Mode to publish a
            new donation.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#D6D3D1] bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                {/* Culinary Category Banner Fallback */}
                <div
                  className={`flex items-center justify-between px-5 py-3 ${
                    item.food_type === "non_vegetarian"
                      ? "bg-orange-50 border-b border-orange-100"
                      : "bg-emerald-50/80 border-b border-emerald-100"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
                    <Utensils className="h-4 w-4" />
                    <span>{item.donor_name}</span>
                  </div>
                  <ListingStatusBadge status={item.status} />
                </div>

                <div className="space-y-3 p-5">
                  <div>
                    <h2 className="text-lg font-bold text-[#1C1917]">
                      {item.food_name}
                    </h2>
                    <p className="mt-1 text-sm font-bold text-[#166534]">
                      {item.available_quantity} {item.unit} available{" "}
                      <span className="font-normal text-[#57534E]">
                        (of {item.total_quantity})
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <FoodTypeBadge type={item.food_type} />
                    <AllergenBadge
                      status={item.allergen_status}
                      allergens={item.allergens}
                    />
                  </div>

                  <div className="space-y-1.5 text-xs text-[#57534E]">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534]" />
                      <span>{item.pickup_address}</span>
                    </p>
                    <p className="flex items-center gap-1.5 font-medium text-[#B45309]">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Collect before {formatDateTime(item.collection_deadline)}{" "}
                        ({formatTimeRemaining(item.collection_deadline)})
                      </span>
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      Donor status: Simulated Demo Account (unverified)
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-stone-100 px-5 py-3.5">
                <Link
                  href={`/claimer/listings/${item.id}`}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    item.available_quantity > 0 && item.status === "active"
                      ? "bg-[#166534] text-white hover:bg-[#14532D]"
                      : "bg-stone-100 text-[#57534E]"
                  }`}
                >
                  {item.available_quantity > 0 && item.status === "active"
                    ? "Reserve Portions"
                    : "View Details"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
