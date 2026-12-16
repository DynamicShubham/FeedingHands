"use client";

import React from "react";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { ClayButton, ClayCard } from "@/components/ui/Clay";

export function RoleGuardBanner({
  requiredRole,
}: {
  requiredRole: "donor" | "claimer";
}) {
  const { account, accounts, switchAccount } = useDemoSession();
  const matching = accounts.filter((a) => a.role === requiredRole);

  return (
    <ClayCard className="mx-auto max-w-xl border border-amber-200 bg-white">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-[#B45309]">
          <AlertCircle className="h-5 w-5" />
        </span>
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#141B29]">
            {requiredRole === "donor"
              ? "Demo Donor Access Required"
              : "Demo Claimer Access Required"}
          </h2>
          <p className="text-sm text-[#475569]">
            {account
              ? `You are currently browsing as ${account.name} (${account.role}). Switch to a simulated ${requiredRole} account to use this screen.`
              : `Choose a simulated ${requiredRole} account below to continue in Demo Mode.`}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {matching.map((acc) => (
              <ClayButton
                key={acc.id}
                type="button"
                variant="primary"
                onClick={() => void switchAccount(acc.id)}
              >
                Switch to {acc.name}
                <ArrowRight className="h-4 w-4" />
              </ClayButton>
            ))}
          </div>
        </div>
      </div>
    </ClayCard>
  );
}
