"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Leaf,
  PackageCheck,
  Utensils,
} from "lucide-react";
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#166534]">
            <Leaf className="h-3.5 w-3.5" />
            Live Application State
          </span>
          <h1 className="mt-2 text-2xl font-bold text-[#1C1917] sm:text-3xl">
            Feeding Hand Impact Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            All counts below are computed live from stored listings and claims
            in the current prototype state.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href="/donor/create"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Donate Surplus Food
          </Link>
          <Link
            href="/claimer"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#D6D3D1] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] hover:bg-stone-50"
          >
            Browse Food
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Portions Donated",
            value: stats?.portions_donated ?? 0,
            hint: "Published meal portions offered by donors",
            icon: Utensils,
            color: "text-[#1C1917]",
          },
          {
            label: "Portions Reserved",
            value: stats?.portions_reserved ?? 0,
            hint: "Open reservations awaiting QR pickup/confirmation",
            icon: Clock,
            color: "text-[#B45309]",
          },
          {
            label: "Portions Collected",
            value: stats?.portions_collected ?? 0,
            hint: "Completed rescues with dual confirmation",
            icon: CheckCircle2,
            color: "text-[#166534]",
          },
          {
            label: "Active Donations",
            value: stats?.active_donations ?? 0,
            hint: "Unexpired listings currently open for claiming",
            icon: PackageCheck,
            color: "text-[#166534]",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-[#D6D3D1] bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                  {card.label}
                </span>
                <Icon className="h-5 w-5 text-[#166534]" />
              </div>
              <p className={`mt-3 text-4xl font-bold ${card.color}`}>
                {loading ? "—" : card.value}
              </p>
              <p className="mt-2 text-xs text-[#57534E]">{card.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#D6D3D1] bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#1C1917]">
          Completed Handovers
        </h2>
        <p className="mt-1 text-sm text-[#57534E]">
          Total verified & dual-confirmed food collections:{" "}
          <strong className="text-[#166534]">
            {loading ? "—" : stats?.completed_collections ?? 0}
          </strong>
        </p>
      </div>
    </div>
  );
}
