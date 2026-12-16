"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, HandHeart, UserPlus, Users } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useDemoSession } from "@/components/DemoSessionProvider";

export default function SignupPage() {
  const router = useRouter();
  const { refreshSession } = useDemoSession();
  const [role, setRole] = useState<"donor" | "claimer">("claimer");
  const [name, setName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setVerifyNotice(null);
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            role,
            name: name.trim(),
            organisation_name: organisation.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || "Could not create account.");
        return;
      }

      if (data.session) {
        await refreshSession();
        router.push(role === "donor" ? "/donor" : "/claimer");
      } else {
        setVerifyNotice(
          "Account created! Check your email and click the verification link before signing in to publish or reserve."
        );
      }
    } catch {
      setErrorMsg("Sign up failed. Check your Supabase configuration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 py-6">
      <div className="rounded-2xl border border-[#D6D3D1] bg-white p-6 shadow-sm space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-[#1C1917]">
            Create Feeding Hand Account
          </h1>
          <p className="text-sm text-[#57534E]">
            Choose your role. One role per account; email verification is
            required before publishing or reserving food.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-[#B91C1C]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {verifyNotice ? (
          <div className="space-y-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-sm text-[#166534]">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-5 w-5" />
              <span>Verify Your Email</span>
            </div>
            <p>{verifyNotice}</p>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#166534] px-4 py-2 font-semibold text-white hover:bg-[#14532D]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("donor")}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                  role === "donor"
                    ? "border-[#166534] bg-emerald-50 text-[#166534]"
                    : "border-[#D6D3D1] bg-white text-[#57534E]"
                }`}
              >
                <HandHeart className="h-5 w-5" />
                <span className="text-sm font-bold">Donor</span>
                <span className="text-xs">Share surplus food</span>
              </button>

              <button
                type="button"
                onClick={() => setRole("claimer")}
                className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                  role === "claimer"
                    ? "border-[#166534] bg-emerald-50 text-[#166534]"
                    : "border-[#D6D3D1] bg-white text-[#57534E]"
                }`}
              >
                <Users className="h-5 w-5" />
                <span className="text-sm font-bold">Claimer</span>
                <span className="text-xs">Reserve & collect food</span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                Full Name / Contact Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. KES College Canteen or Aarav Mehta"
                className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                Organisation / College / NGO (optional)
              </label>
              <input
                type="text"
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
                className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? "Creating Account..." : `Sign Up as ${role}`}
            </button>
          </form>
        )}

        <div className="border-t border-stone-100 pt-4 text-center text-sm text-[#57534E]">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#166534] hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
