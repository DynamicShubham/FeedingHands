"use client";

import React from "react";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";

export function RoleGuardBanner({
  requiredRole,
}: {
  requiredRole: "donor" | "claimer";
}) {
  const { account, accounts, switchAccount } = useDemoSession();
  const matching = accounts.filter((a) => a.role === requiredRole);

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-amber-300 bg-amber-50 p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#1C1917]">
            {requiredRole === "donor"
              ? "Demo Donor Access Required"
              : "Demo Claimer Access Required"}
          </h2>
          <p className="text-sm text-[#57534E]">
            {account
              ? `You are currently browsing as ${account.name} (${account.role}). Switch to a simulated ${requiredRole} account to use this screen.`
              : `Choose a simulated ${requiredRole} account below to continue in Demo Mode.`}
          </p>
          <div className="flex flex-wrap gap-2">
            {matching.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => void switchAccount(acc.id)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
              >
                Switch to {acc.name}
                <ArrowRight className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
