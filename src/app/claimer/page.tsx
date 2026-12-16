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
import { ClayBanner, ClayCard } from "@/components/ui/Clay";
import { formatDateTime, formatTimeRemaining } from "@/lib/format";
import type { FoodType, Listing } from "@/types/domain";

export default function ClaimerFeedPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [listings, setListings] = useState<Listing[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [query, setQuery] = useState("");
  const [foodType, setFoodType] = useState<FoodType | "all">("all");
  const [excludeAllergen, setExcludeAllergen] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [excludeUnknownAllergens, setExcludeUnknownAllergens] = useState(false);

  const buildParams = useCallback(
    (cursor?: string | null) => {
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
      params.set("limit", "12");
      if (cursor) params.set("cursor", cursor);
      return params;
    },
    [foodType, onlyAvailable, excludeUnknownAllergens, excludeAllergen, query]
  );

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/listings?${buildParams().toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success) {
        setListings(json.data.listings);
        setNextCursor(json.data.next_cursor ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  const loadMore = async () => {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/listings?${buildParams(nextCursor).toString()}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.success) {
        setListings((prev) => [...prev, ...json.data.listings]);
        setNextCursor(json.data.next_cursor ?? null);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading demo session...
      </div>
    );
  }

  if (!account || account.role !== "claimer") {
    return <RoleGuardBanner requiredRole="claimer" />;
  }

  return (
    <div className="space-y-6 pb-12">
      <ClayBanner
        eyebrow="Claimer Feed"
        badge={<DemoBadge label={account.badge_label} />}
        title="Available Surplus Food"
        subtitle={`Browsing as ${account.name} (${account.organisation_name}) • Sorted by soonest pickup cutoff`}
        actions={
          <Link
            href="/claimer/claims"
            className="fh-clay-btn-primary inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-sm font-bold"
          >
            <TicketCheck className="h-4 w-4" />
            My Reservations & QR Codes
          </Link>
        }
      />

      {/* Filters */}
      <ClayCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#3B1AF5]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search food, canteen, or area..."
              className="w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/70 py-2 pl-9 pr-3 text-sm text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#3B1AF5]" />
            <select
              aria-label="Filter by diet category"
              value={foodType}
              onChange={(e) => setFoodType(e.target.value as FoodType | "all")}
              className="rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/70 px-3 py-2 text-sm font-bold text-[#141B29] focus:border-[#3B1AF5] focus:outline-none"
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
            className="w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/70 px-3 py-2 text-sm text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none sm:w-56"
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-[#475569]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-[#DBE3F4] text-[#3B1AF5]"
            />
            Show only listings with available portions
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={excludeUnknownAllergens}
              onChange={(e) => setExcludeUnknownAllergens(e.target.checked)}
              className="h-4 w-4 rounded border-[#DBE3F4] text-[#3B1AF5]"
            />
            Hide listings with unconfirmed allergens
          </label>
        </div>
      </ClayCard>

      {/* Feed Grid */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="fh-clay-card h-64 animate-pulse p-5" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <ClayCard className="p-10 text-center space-y-2">
          <p className="text-base font-extrabold text-[#141B29]">
            No matching surplus food available right now
          </p>
          <p className="text-sm text-[#475569]">
            Try clearing your filters or switch to Demo Donor Mode to publish a
            new donation.
          </p>
        </ClayCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <article
              key={item.id}
              className="fh-clay-card flex flex-col justify-between overflow-hidden border border-white/80"
            >
              <div>
                <div
                  className={`flex items-center justify-between px-5 py-3 ${
                    item.food_type === "non_vegetarian"
                      ? "bg-amber-50 border-b border-amber-100"
                      : "bg-[#22D3F8]/20 border-b border-cyan-100"
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#141B29]">
                    <Utensils className="h-4 w-4 text-[#3B1AF5]" />
                    <span>{item.donor_name}</span>
                  </div>
                  <ListingStatusBadge status={item.status} />
                </div>

                <div className="space-y-3 p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#141B29]">
                      {item.food_name}
                    </h2>
                    <p className="mt-1 text-sm font-extrabold text-[#166534]">
                      {item.available_quantity} {item.unit} available{" "}
                      <span className="font-medium text-[#475569]">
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

                  <div className="space-y-1.5 text-xs text-[#475569]">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B1AF5]" />
                      <span>{item.pickup_address}</span>
                    </p>
                    <p className="flex items-center gap-1.5 font-bold text-[#B45309]">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Collect before {formatDateTime(item.collection_deadline)}{" "}
                        ({formatTimeRemaining(item.collection_deadline)})
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#EEF3FF] px-5 py-3.5">
                <Link
                  href={`/claimer/listings/${item.id}`}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 py-2 text-sm font-bold ${
                    item.available_quantity > 0 && item.status === "active"
                      ? "fh-clay-btn-primary"
                      : "fh-clay-btn-secondary border border-[#DBE3F4] text-[#475569]"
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

      {nextCursor && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            className="fh-clay-btn-secondary inline-flex min-h-[44px] items-center border border-[#DBE3F4] px-6 py-2 text-sm font-bold"
          >
            {loadingMore ? "Loading..." : "Load more listings"}
          </button>
        </div>
      )}
    </div>
  );
}
