"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  HandHeart,
  MapPin,
  Menu,
  QrCode,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { HeroIllustration } from "@/components/HeroIllustration";
import { AllergenBadge, FoodTypeBadge } from "@/components/StatusBadges";
import { CheckBullet, ClayButton, ClayCard } from "@/components/ui/Clay";
import { formatDateTime, formatTimeRemaining } from "@/lib/format";
import type { Listing } from "@/types/domain";

export default function LandingPage() {
  const router = useRouter();
  const { account, accounts, switchAccount } = useDemoSession();
  const [sampleListings, setSampleListings] = useState<Listing[]>([]);
  const [loadingSamples, setLoadingSamples] = useState(true);
  const [enteringRole, setEnteringRole] = useState<"donor" | "claimer" | null>(
    null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/listings?limit=3", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data?.listings)) {
          setSampleListings(json.data.listings.slice(0, 3));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSamples(false));
  }, []);

  const handleEnterRole = async (role: "donor" | "claimer") => {
    setEnteringRole(role);
    try {
      if (account && !account.is_demo && account.role === role) {
        router.push(role === "donor" ? "/donor" : "/claimer");
        return;
      }
      const target =
        accounts.find((a) => a.role === role)?.id ||
        (role === "donor" ? "demo-donor-kes" : "demo-claimer-aarav");
      await switchAccount(target);
      router.push(role === "donor" ? "/donor" : "/claimer");
    } finally {
      setEnteringRole(null);
    }
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Signature Indigo Framed Claymorphic Hero Shell (inspired by reference) */}
      <section
        aria-label="Feeding Hand introduction"
        className="rounded-[28px] bg-[#3B1AF5] p-3 shadow-xl sm:rounded-[34px] sm:p-6 lg:p-8"
      >
        <div className="fh-clay-hero px-5 py-5 sm:px-10 sm:py-8 lg:px-12 lg:py-10">
          {/* Top Navigation Bar inside Hero Canvas */}
          <header className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-[#141B29]"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B1AF5] text-white"
                style={{ boxShadow: "var(--fh-shadow-clay-btn)" }}
              >
                <HandHeart className="h-5 w-5" />
              </span>
              <span>feeding hand</span>
            </Link>

            <nav
              aria-label="Primary"
              className="hidden items-center gap-7 text-sm font-semibold text-[#141B29] md:flex"
            >
              <a
                href="#how-it-works"
                className="rounded-md px-1 py-1 hover:text-[#3B1AF5]"
              >
                How it works
              </a>
              <a
                href="#sample-listings"
                className="rounded-md px-1 py-1 hover:text-[#3B1AF5]"
              >
                Sample food
              </a>
              <Link
                href="/impact"
                className="rounded-md px-1 py-1 hover:text-[#3B1AF5]"
              >
                Impact
              </Link>
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              <Link
                href="/login"
                className="inline-flex min-h-[40px] items-center justify-center rounded-[10px] border-2 border-[#3B1AF5] bg-white/30 px-4 py-1.5 text-sm font-bold text-[#141B29] transition-colors hover:bg-white/60"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="fh-clay-btn-primary inline-flex min-h-[40px] items-center justify-center px-4 py-1.5 text-sm font-bold"
              >
                Sign up
              </Link>
            </div>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-[#141B29] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </header>

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile navigation"
              className="mt-4 flex flex-col gap-2 rounded-2xl bg-white/90 p-4 text-sm font-semibold text-[#141B29] md:hidden"
            >
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-2 hover:bg-indigo-50"
              >
                How it works
              </a>
              <a
                href="#sample-listings"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-2 hover:bg-indigo-50"
              >
                Sample food
              </a>
              <Link
                href="/impact"
                className="rounded-lg px-2 py-2 hover:bg-indigo-50"
              >
                Impact
              </Link>
              <div className="mt-1 flex gap-2">
                <Link
                  href="/login"
                  className="flex-1 rounded-xl border-2 border-[#3B1AF5] py-2 text-center font-bold text-[#3B1AF5]"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="fh-clay-btn-primary flex-1 py-2 text-center font-bold"
                >
                  Sign up
                </Link>
              </div>
            </nav>
          )}

          {/* Hero Two-Column Content */}
          <div className="mt-8 grid items-center gap-8 lg:mt-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-bold text-[#141B29] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#3B1AF5]" />
                <span>Surplus Food Rescue • Demo Mode Ready</span>
              </div>

              <h1 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-[#141B29] sm:text-5xl lg:text-[54px]">
                Surplus food that finds its table
              </h1>

              <ul className="space-y-3 pt-1">
                <CheckBullet text="Describe surplus meals in plain words with donor review" />
                <CheckBullet text="Reserve exact portions before pickup cutoffs" />
                <CheckBullet text="Collect in person with single-use QR confirmation" />
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <ClayButton
                  type="button"
                  variant="primary"
                  disabled={enteringRole !== null}
                  onClick={() => void handleEnterRole("donor")}
                >
                  <Utensils className="h-4 w-4" />
                  {enteringRole === "donor" ? "Opening..." : "Donate food"}
                  <ArrowRight className="h-4 w-4" />
                </ClayButton>

                <ClayButton
                  type="button"
                  variant="secondary"
                  disabled={enteringRole !== null}
                  onClick={() => void handleEnterRole("claimer")}
                >
                  <span>
                    {enteringRole === "claimer" ? "Opening..." : "Find food"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </ClayButton>
              </div>

              <p className="text-xs font-medium text-[#141B29]/85">
                Prototype Demo Mode uses simulated Donor and Claimer personas—no
                real identity check required to explore.
              </p>
            </div>

            <div className="flex justify-center lg:col-span-6 lg:justify-end">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works (Describe, Reserve, Collect with QR) */}
      <section id="how-it-works" className="space-y-6 px-1">
        <div className="space-y-1.5">
          <span className="inline-block rounded-full bg-[#E0E7FF] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#3B1AF5]">
            How it works
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#141B29] sm:text-3xl">
            Three clear steps from kitchen counter to community table
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              icon: Sparkles,
              title: "Describe & confirm",
              body: "Donors enter surplus food in plain text or manually, verify allergens and deadlines, confirm the pickup location, and publish.",
            },
            {
              step: "02",
              icon: ShieldCheck,
              title: "Reserve portions",
              body: "Students, volunteers, and NGOs filter nearby meals by diet and allergens, then reserve exact available portions atomically.",
            },
            {
              step: "03",
              icon: QrCode,
              title: "Collect with QR",
              body: "Claimers show a single-use pickup QR code at the counter. Donor handover and claimer receipt both confirm collection.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <ClayCard key={card.step} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#22D3F8]/35 text-[#3B1AF5]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-extrabold tracking-wider text-[#3B1AF5]">
                    STEP {card.step}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-[#141B29]">
                  {card.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#475569]">
                  {card.body}
                </p>
              </ClayCard>
            );
          })}
        </div>
      </section>

      {/* Sample Listings Section */}
      <section id="sample-listings" className="space-y-6 px-1">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#B45309]">
              Sample Data
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#141B29] sm:text-3xl">
              Sample surplus food listings
            </h2>
            <p className="text-sm text-[#475569]">
              Pre-seeded sample listings shown for demonstration—no payments,
              prices, ratings, or delivery.
            </p>
          </div>

          <ClayButton
            type="button"
            variant="secondary"
            onClick={() => void handleEnterRole("claimer")}
            className="border border-[#DBE3F4]"
          >
            Browse all listings
            <ArrowRight className="h-4 w-4" />
          </ClayButton>
        </div>

        {loadingSamples ? (
          <div className="grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="fh-clay-card h-60 animate-pulse p-6"
              />
            ))}
          </div>
        ) : sampleListings.length === 0 ? (
          <ClayCard className="text-center text-sm text-[#475569]">
            No active sample listings right now. Click &ldquo;Donate food&rdquo;
            to publish one.
          </ClayCard>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {sampleListings.map((item) => (
              <ClayCard
                key={item.id}
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-[11px] font-bold text-[#3B1AF5]">
                      Sample Listing
                    </span>
                    <span className="text-xs font-bold text-[#166534]">
                      {item.available_quantity} {item.unit} left
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-[#141B29]">
                    {item.food_name}
                  </h3>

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
                      <span>{item.area_label || item.pickup_address}</span>
                    </p>
                    <p className="flex items-center gap-1.5 font-semibold text-[#B45309]">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Collect by {formatDateTime(item.collection_deadline)} (
                        {formatTimeRemaining(item.collection_deadline)})
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleEnterRole("claimer")}
                  className="fh-clay-btn-primary inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold"
                >
                  Open in Claimer Mode
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </ClayCard>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="fh-clay-card border border-white/80 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-base font-extrabold text-[#141B29]">
              <HandHeart className="h-5 w-5 text-[#3B1AF5]" />
              <span>Feeding Hand</span>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#475569]">
              Surplus food rescue prototype. Donors confirm food details,
              allergens, and pickup cutoffs; Feeding Hand does not verify food
              safety or provide delivery.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-bold text-[#141B29]">
            <Link href="/donor" className="hover:text-[#3B1AF5]">
              Donor Dashboard
            </Link>
            <Link href="/claimer" className="hover:text-[#3B1AF5]">
              Find Food
            </Link>
            <Link href="/impact" className="hover:text-[#3B1AF5]">
              Impact
            </Link>
            <Link href="/login" className="hover:text-[#3B1AF5]">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-[#3B1AF5]">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
