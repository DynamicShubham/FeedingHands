"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, LogIn } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useDemoSession } from "@/components/DemoSessionProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useDemoSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        // Generic error per SECURITY.md
        setErrorMsg("Invalid email or password.");
        return;
      }

      await refreshSession();
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role === "donor") router.push("/donor");
      else if (profile?.role === "admin") router.push("/admin");
      else router.push("/claimer");
    } catch {
      setErrorMsg("Sign in could not be completed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-6">
      <div className="rounded-2xl border border-[#D6D3D1] bg-white p-6 shadow-sm space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-[#1C1917]">Sign In</h1>
          <p className="text-sm text-[#57534E]">
            Sign in with your Feeding Hand email and password.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-sm font-medium text-[#1C1917]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-sm font-medium text-[#1C1917]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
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
            <LogIn className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="border-t border-stone-100 pt-4 text-center text-sm text-[#57534E]">
          Need an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#166534] hover:underline"
          >
            Create one
          </Link>{" "}
          or{" "}
          <Link href="/" className="font-semibold text-[#B45309] hover:underline">
            use Demo Mode
          </Link>
          .
        </div>
      </div>
    </div>
  );
}
