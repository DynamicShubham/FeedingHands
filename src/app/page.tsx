"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  HandHeart,
  Leaf,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { DemoBadge } from "@/components/StatusBadges";
import type { PlatformImpactStats } from "@/services/analytics";

export default function LandingPage() {
  const router = useRouter();
  const { accounts, switchAccount } = useDemoSession();
  const [impact, setImpact] = useState<PlatformImpactStats | null>(null);
  const [entering, setEntering] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setImpact(j.data.platform);
      })
      .catch(() => {});
  }, []);

  const enterRole = async (accountId: string, destination: string) => {
    setEntering(accountId);
    try {
      await switchAccount(accountId);
      router.push(destination);
    } finally {
      setEntering(null);
    }
  };

  const donors = accounts.filter((a) => a.role === "donor");
  const claimers = accounts.filter((a) => a.role === "claimer");

  return (
    <div className="space-y-12 pb-12">
      {/* Hero */}
      <section className="overflow-hidden rounded-2xl border border-[#D6D3D1] bg-white p-6 shadow-sm sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#166534]">
                <Leaf className="h-3.5 w-3.5" />
                Surplus Food Rescue Platform
              </span>
              <DemoBadge label="Hackathon Demo Mode" />
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#1C1917] sm:text-4xl lg:text-5xl">
              Good surplus food should feed people, not landfills.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[#57534E] sm:text-lg">
              Feeding Hand connects college canteens, restaurants, and events
              with nearby students and NGOs. Donors post surplus meals in
              seconds, claimers reserve exact portions, and QR pickup codes
              confirm every handover.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                disabled={entering !== null}
                onClick={() =>
                  enterRole(donors[0]?.id || "demo-donor-kes", "/donor")
                }
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#166534] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] disabled:opacity-60"
              >
                <Utensils className="h-4 w-4" />
                Enter Demo Donor Mode
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                disabled={entering !== null}
                onClick={() =>
                  enterRole(claimers[0]?.id || "demo-claimer-aarav", "/claimer")
                }
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border-2 border-[#166534] bg-white px-5 py-3 text-sm font-semibold text-[#166534] transition-colors hover:bg-emerald-50 disabled:opacity-60"
              >
                <Users className="h-4 w-4" />
                Enter Demo Claimer Mode
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#57534E]">
              No real identity verification required in Demo Mode. Switch
              between simulated Donor and Claimer personas anytime from the top
              bar.
            </p>
          </div>

          {/* Live Impact Snapshot */}
          <div className="rounded-xl border border-stone-200 bg-[#FAFAF7] p-5 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[#57534E]">
                Live Platform State
              </h2>
              <Link
                href="/impact"
                className="text-xs font-semibold text-[#166534] hover:underline"
              >
                Full impact →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium text-[#57534E]">
                  Portions Donated
                </p>
                <p className="mt-1 text-2xl font-bold text-[#1C1917]">
                  {impact ? impact.portions_donated : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium text-[#57534E]">
                  Active Listings
                </p>
                <p className="mt-1 text-2xl font-bold text-[#166534]">
                  {impact ? impact.active_donations : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium text-[#57534E]">
                  Currently Reserved
                </p>
                <p className="mt-1 text-2xl font-bold text-[#B45309]">
                  {impact ? impact.portions_reserved : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-xs font-medium text-[#57534E]">
                  Portions Collected
                </p>
                <p className="mt-1 text-2xl font-bold text-[#166534]">
                  {impact ? impact.portions_collected : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Selection Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-[#1C1917]">
              Choose a Demo Role to Start
            </h2>
            <p className="text-sm text-[#57534E]">
              Every account below is a simulated demo persona so you can test
              the complete donor-to-claimer-to-QR handover journey.
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Donor Card */}
          <div className="flex flex-col justify-between rounded-xl border border-[#D6D3D1] bg-white p-6 shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-[#166534]">
                  <HandHeart className="h-5 w-5" />
                </span>
                <DemoBadge label="Simulated Donor" />
              </div>
              <h3 className="text-xl font-bold text-[#1C1917]">
                I have surplus food (Donor)
              </h3>
              <p className="text-sm text-[#57534E]">
                For college canteens, restaurants, and event organisers.
                Describe food in plain language or enter manually, confirm
                allergens and pickup location, publish, and verify claimer QR
                codes at handover.
              </p>
            </div>

            <div className="mt-6 space-y-2">
              {donors.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={entering !== null}
                  onClick={() => enterRole(d.id, "/donor")}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-left text-sm font-semibold text-[#166534] transition-colors hover:bg-emerald-100"
                >
                  <span>
                    {d.name}{" "}
                    <span className="font-normal text-[#57534E]">
                      — {d.organisation_name}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Claimer Card */}
          <div className="flex flex-col justify-between rounded-xl border border-[#D6D3D1] bg-white p-6 shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-[#B45309]">
                  <Users className="h-5 w-5" />
                </span>
                <DemoBadge label="Simulated Claimer" />
              </div>
              <h3 className="text-xl font-bold text-[#1C1917]">
                I want to rescue food (Claimer)
              </h3>
              <p className="text-sm text-[#57534E]">
                For students, campus volunteers, and NGOs. Filter available
                meals by diet and availability, reserve exact portions without
                overselling, show your single-use QR code, and confirm receipt.
              </p>
            </div>

            <div className="mt-6 space-y-2">
              {claimers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={entering !== null}
                  onClick={() => enterRole(c.id, "/claimer")}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-left text-sm font-semibold text-[#B45309] transition-colors hover:bg-amber-100"
                >
                  <span>
                    {c.name}{" "}
                    <span className="font-normal text-[#57534E]">
                      — {c.organisation_name}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="rounded-2xl border border-[#D6D3D1] bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-[#1C1917]">
          How Food Rescue Works End-to-End
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              step: "1. Describe & Review",
              desc: "Donors enter natural text or fill fields manually, confirm allergens (never guessed), and explicitly approve the preview.",
            },
            {
              icon: MapPin,
              step: "2. Confirm Location & Publish",
              desc: "Pickup address is confirmed before the listing goes live to nearby claimers.",
            },
            {
              icon: ShieldCheck,
              step: "3. Atomic Portion Reservation",
              desc: "Claimers reserve exact portions; server-side atomic checks prevent overselling.",
            },
            {
              icon: QrCode,
              step: "4. QR Verify & Dual Confirm",
              desc: "Single-use SHA-256 QR token is verified by the donor, followed by handover and claimer receipt confirmation.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="space-y-2">
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAFAF7] border border-stone-200 text-[#166534]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-[#1C1917]">{item.step}</h3>
                <p className="text-sm text-[#57534E]">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-stone-200 bg-[#FAFAF7] p-4 text-xs text-[#57534E]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#166534]" />
          <span>
            Why it matters: Reducing food waste lowers methane emissions and
            directs wholesome surplus meals to students and community kitchens
            before collection cutoffs expire.
          </span>
        </div>
      </section>
    </div>
  );
}
