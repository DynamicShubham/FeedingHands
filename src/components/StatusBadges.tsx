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
      cls: "bg-stone-100 text-stone-700 border-stone-300",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    pending_confirmation: {
      label: "Pending confirmation",
      cls: "bg-amber-50 text-[#B45309] border-amber-300",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    active: {
      label: "Active",
      cls: "bg-emerald-50 text-[#166534] border-emerald-300",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    full: {
      label: "Fully reserved",
      cls: "bg-stone-100 text-stone-700 border-stone-300",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    expired: {
      label: "Expired",
      cls: "bg-stone-100 text-stone-600 border-stone-300",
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}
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
      cls: "bg-blue-50 text-[#1D4ED8] border-blue-200",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    pickup_pending: {
      label: "Awaiting confirmation",
      cls: "bg-amber-50 text-[#B45309] border-amber-300",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    collected: {
      label: "Collected",
      cls: "bg-emerald-50 text-[#166534] border-emerald-300",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    cancelled: {
      label: "Cancelled",
      cls: "bg-red-50 text-[#B91C1C] border-red-200",
      icon: <XCircle className="h-3.5 w-3.5" />,
    },
    expired: {
      label: "Expired",
      cls: "bg-stone-100 text-stone-600 border-stone-300",
      icon: <Clock className="h-3.5 w-3.5" />,
    },
  };

  const item = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}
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
      cls: "bg-emerald-50 text-[#166534] border-emerald-300",
    },
    vegan: {
      label: "Vegan",
      cls: "bg-teal-50 text-teal-800 border-teal-300",
    },
    non_vegetarian: {
      label: "Non-Vegetarian",
      cls: "bg-orange-50 text-orange-800 border-orange-300",
    },
    unknown: {
      label: "Diet Unspecified",
      cls: "bg-stone-100 text-stone-700 border-stone-300",
    },
  };

  const item = map[type];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${item.cls}`}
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
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-[#166534]">
        <CheckCircle2 className="h-3 w-3" />
        No common allergens (donor confirmed)
      </span>
    );
  }
  if (status === "known") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#B45309]">
        <ShieldAlert className="h-3 w-3" />
        Contains: {allergens.join(", ")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
      <HelpCircle className="h-3 w-3" />
      Allergens not confirmed
    </span>
  );
}

export function DemoBadge({ label = "Demo Mode (Simulated)" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#1D4ED8]">
      <Sparkles className="h-3 w-3" />
      {label}
    </span>
  );
}
