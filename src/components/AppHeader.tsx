"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HandHeart,
  History,
  LayoutDashboard,
  LogIn,
  PlusCircle,
  QrCode,
  Search,
  TicketCheck,
  User,
  UserCheck,
  BarChart3,
  RotateCcw,
  WifiOff,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { account, accounts, switchAccount, resetDemoData, loading } =
    useDemoSession();
  const [switching, setSwitching] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  const handleRoleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    if (!id) return;
    setSwitching(true);
    try {
      const next = await switchAccount(id);
      if (next) {
        if (next.role === "donor" && pathname.startsWith("/claimer")) {
          router.push("/donor");
        } else if (next.role === "claimer" && pathname.startsWith("/donor")) {
          router.push("/claimer");
        } else {
          router.refresh();
        }
      }
    } finally {
      setSwitching(false);
    }
  };

  const handleReset = async () => {
    setSwitching(true);
    try {
      await resetDemoData();
      window.location.reload();
    } finally {
      setSwitching(false);
    }
  };

  const navLinks =
    account?.role === "donor"
      ? [
          { href: "/donor", label: "Donor Dashboard", icon: LayoutDashboard },
          { href: "/donor/create", label: "Donate Food", icon: PlusCircle },
          { href: "/donor/verify", label: "Verify Pickup", icon: QrCode },
          { href: "/history", label: "History", icon: History },
          { href: "/profile", label: "Profile", icon: User },
          { href: "/impact", label: "Impact", icon: BarChart3 },
        ]
      : account?.role === "claimer"
      ? [
          { href: "/claimer", label: "Find Food", icon: Search },
          {
            href: "/claimer/claims",
            label: "My Reservations",
            icon: TicketCheck,
          },
          { href: "/history", label: "History", icon: History },
          { href: "/profile", label: "Profile", icon: User },
          { href: "/impact", label: "Impact", icon: BarChart3 },
        ]
      : [
          { href: "/donor", label: "Donor View", icon: LayoutDashboard },
          { href: "/claimer", label: "Find Food", icon: Search },
          { href: "/impact", label: "Impact", icon: BarChart3 },
          { href: "/login", label: "Sign In", icon: LogIn },
        ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#D6D3D1] bg-white/95 backdrop-blur">
      {offline && (
        <div className="flex items-center justify-center gap-2 border-b border-red-200 bg-red-50 px-4 py-1.5 text-xs font-semibold text-[#B91C1C]">
          <WifiOff className="h-3.5 w-3.5" />
          You appear offline. Actions cannot be saved until connection is restored.
        </div>
      )}
      {/* Session Mode Disclosure Banner */}
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-[#B45309]">
        {account && !account.is_demo
          ? `Signed in via Supabase Auth as ${account.name} (${account.role}) — ${account.badge_label}`
          : "Demo Mode Active — Demo accounts are simulated for hackathon demonstration (use Sign In for Supabase Auth)."}
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#166534]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#166534] text-white">
              <HandHeart className="h-5 w-5" />
            </span>
            <span>Feeding Hand</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    (item.href !== "/donor" &&
                      item.href !== "/claimer" &&
                      pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#166534] text-white"
                      : "text-[#57534E] hover:bg-stone-100 hover:text-[#1C1917]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] px-2.5 py-1">
            <UserCheck className="h-4 w-4 shrink-0 text-[#166534]" />
            <label htmlFor="demo-role-switcher" className="sr-only">
              Switch Demo Account
            </label>
            <select
              id="demo-role-switcher"
              value={account?.id || ""}
              onChange={handleRoleChange}
              disabled={loading || switching}
              className="max-w-[210px] bg-transparent py-1 text-sm font-medium text-[#1C1917] focus:outline-none"
            >
              <option value="" disabled>
                Choose Demo Role...
              </option>
              <optgroup label="Demo Donors">
                {accounts
                  .filter((a) => a.role === "donor")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      Donor: {a.name}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Demo Claimers">
                {accounts
                  .filter((a) => a.role === "claimer")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      Claimer: {a.name}
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={switching}
            title="Reset sample demo data"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#D6D3D1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#57534E] hover:bg-stone-50 hover:text-[#1C1917] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-stone-200 px-4 py-2 md:hidden">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                active
                  ? "bg-[#166534] text-white"
                  : "bg-stone-100 text-[#57534E]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
