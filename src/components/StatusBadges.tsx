import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Leaf,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import type {
  AllergenStatus,
  ClaimStatus,
  FoodType,
  ListingStatus,
} from "@/types/domain";

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  const map: Record<
    ListingStatus,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    draft: {
      label: "Draft",
      cls: "bg-slate-100 text-slate-700 border-slate-200",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    pending_confirmation: {
      label: "Pending confirmation",
      cls: "bg-amber-50 text-[#B45309] border-amber-200",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    active: {
      label: "Active",
      cls: "bg-emerald-50 text-[#166534] border-emerald-200",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    full: {
      label: "Fully reserved",
      cls: "bg-slate-100 text-slate-700 border-slate-200",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    expired: {
      label: "Expired",
      cls: "bg-slate-100 text-slate-600 border-slate-200",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    cancelled: {
      label: "Cancelled",
      cls: "bg-red-50 text-[#B91C1C] border-red-200",
      icon: <XCircle className="h-3.5 w-3.5" />,
    },
  };

  const item = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold shadow-xs ${item.cls}`}
    >
      {item.icon}
      {item.label}
    </span>
  );
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const map: Record<
    ClaimStatus,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    reserved: {
      label: "Reserved",
      cls: "bg-[#EEF3FF] text-[#3B1AF5] border-indigo-200",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    pickup_pending: {
      label: "Awaiting confirmation",
      cls: "bg-amber-50 text-[#B45309] border-amber-200",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    collected: {
      label: "Collected",
      cls: "bg-emerald-50 text-[#166534] border-emerald-200",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    cancelled: {
      label: "Cancelled",
      cls: "bg-red-50 text-[#B91C1C] border-red-200",
      icon: <XCircle className="h-3.5 w-3.5" />,
    },
    expired: {
      label: "Expired",
      cls: "bg-slate-100 text-slate-600 border-slate-200",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
  };

  const item = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold shadow-xs ${item.cls}`}
    >
      {item.icon}
      {item.label}
    </span>
  );
}

export function FoodTypeBadge({ type }: { type: FoodType }) {
  const map: Record<FoodType, { label: string; cls: string }> = {
    vegetarian: {
      label: "Vegetarian",
      cls: "bg-emerald-50 text-[#166534] border-emerald-200",
    },
    vegan: {
      label: "Vegan",
      cls: "bg-cyan-50 text-cyan-800 border-cyan-200",
    },
    non_vegetarian: {
      label: "Non-Vegetarian",
      cls: "bg-orange-50 text-orange-800 border-orange-200",
    },
    unknown: {
      label: "Diet Unspecified",
      cls: "bg-slate-100 text-slate-700 border-slate-200",
    },
  };

  const item = map[type];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${item.cls}`}
    >
      <Leaf className="h-3 w-3" />
      {item.label}
    </span>
  );
}

export function AllergenBadge({
  status,
  allergens,
}: {
  status: AllergenStatus;
  allergens: string[];
}) {
  if (status === "confirmed_none") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#166534]">
        <CheckCircle2 className="h-3 w-3" />
        No common allergens (donor confirmed)
      </span>
    );
  }
  if (status === "known") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#B45309]">
        <ShieldAlert className="h-3 w-3" />
        Contains: {allergens.join(", ")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
      <HelpCircle className="h-3 w-3" />
      Allergens not confirmed
    </span>
  );
}

export function DemoBadge({ label = "Demo Mode (Simulated)" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white/90 px-2.5 py-0.5 text-xs font-bold text-[#3B1AF5] shadow-xs">
      <Sparkles className="h-3 w-3" />
      {label}
    </span>
  );
}
