"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, HandHeart, LogIn } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { ClayButton } from "@/components/ui/Clay";

function GoogleGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.29v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.61l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession } = useDemoSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setErrorMsg(
          error.message ||
            "Google sign-in is not enabled in Supabase Auth yet."
        );
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg("Could not start Google sign-in.");
      setGoogleLoading(false);
    }
  };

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
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[28px] bg-[#3B1AF5] p-2.5 shadow-xl">
        <div className="fh-clay-card space-y-5 p-6 sm:p-8">
          <div className="space-y-1.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#22D3F8]/35 text-[#3B1AF5]">
              <HandHeart className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#141B29]">Sign In</h1>
            <p className="text-sm text-[#475569]">
              Continue with your Google account or sign in with email and
              password.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-bold text-[#B91C1C]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <ClayButton
            type="button"
            variant="secondary"
            disabled={googleLoading || loading}
            onClick={() => void handleGoogleLogin()}
            className="w-full border border-[#DBE3F4] text-[#141B29]"
          >
            <GoogleGlyph />
            {googleLoading ? "Redirecting to Google..." : "Continue with Google"}
          </ClayButton>

          <div className="relative flex items-center py-1">
            <div className="grow border-t border-[#DBE3F4]" />
            <span className="mx-3 shrink text-xs font-bold uppercase text-[#475569]">
              or
            </span>
            <div className="grow border-t border-[#DBE3F4]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1 block text-sm font-bold text-[#141B29]"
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
                className="w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/60 px-3.5 py-2.5 text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-sm font-bold text-[#141B29]"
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
                className="w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/60 px-3.5 py-2.5 text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none"
              />
            </div>

            <ClayButton
              type="submit"
              variant="primary"
              disabled={loading || googleLoading}
              className="w-full"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Signing in..." : "Sign In with Email"}
            </ClayButton>
          </form>

          <div className="border-t border-[#EEF3FF] pt-4 text-center text-sm text-[#475569]">
            Need an account?{" "}
            <Link
              href="/signup"
              className="font-bold text-[#3B1AF5] hover:underline"
            >
              Create one
            </Link>{" "}
            or{" "}
            <Link
              href="/"
              className="font-bold text-[#B45309] hover:underline"
            >
              use Demo Mode
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
