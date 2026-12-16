"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, PackageCheck, Utensils } from "lucide-react";
import { ClayBanner, ClayCard } from "@/components/ui/Clay";
import type { PlatformImpactStats } from "@/services/analytics";

export default function ImpactDashboardPage() {
  const [stats, setStats] = useState<PlatformImpactStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setStats(j.data.platform);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 pb-12">
      <ClayBanner
        eyebrow="Live Application State"
        title="Feeding Hand Impact Dashboard"
        subtitle="Every count below is computed live from stored listings and claims in the current prototype state."
        actions={
          <>
            <Link
              href="/donor/create"
              className="fh-clay-btn-primary inline-flex min-h-[44px] items-center px-4 py-2 text-sm font-bold"
            >
              Donate Surplus Food
            </Link>
            <Link
              href="/claimer"
              className="fh-clay-btn-secondary inline-flex min-h-[44px] items-center px-4 py-2 text-sm font-bold"
            >
              Browse Food
            </Link>
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Portions Donated",
            value: stats?.portions_donated ?? 0,
            hint: "Published meal portions offered by donors",
            icon: Utensils,
            color: "text-[#141B29]",
            chip: "bg-[#E0E7FF] text-[#3B1AF5]",
          },
          {
            label: "Portions Reserved",
            value: stats?.portions_reserved ?? 0,
            hint: "Open reservations awaiting QR pickup/confirmation",
            icon: Clock,
            color: "text-[#B45309]",
            chip: "bg-amber-100 text-[#B45309]",
          },
          {
            label: "Portions Collected",
            value: stats?.portions_collected ?? 0,
            hint: "Completed rescues with dual confirmation",
            icon: CheckCircle2,
            color: "text-[#166534]",
            chip: "bg-emerald-100 text-[#166534]",
          },
          {
            label: "Active Donations",
            value: stats?.active_donations ?? 0,
            hint: "Unexpired listings currently open for claiming",
            icon: PackageCheck,
            color: "text-[#3B1AF5]",
            chip: "bg-[#22D3F8]/30 text-[#141B29]",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <ClayCard key={card.label}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wide text-[#475569]">
                  {card.label}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.chip}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={`mt-3 text-4xl font-extrabold ${card.color}`}>
                {loading ? "—" : card.value}
              </p>
              <p className="mt-2 text-xs text-[#475569]">{card.hint}</p>
            </ClayCard>
          );
        })}
      </div>

      <ClayCard>
        <h2 className="text-base font-extrabold text-[#141B29]">
          Completed Handovers
        </h2>
        <p className="mt-1 text-sm text-[#475569]">
          Total verified & dual-confirmed food collections:{" "}
          <strong className="text-[#166534]">
            {loading ? "—" : stats?.completed_collections ?? 0}
          </strong>
        </p>
      </ClayCard>
    </div>
  );
}
