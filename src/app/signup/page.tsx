"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, HandHeart, UserPlus, Users } from "lucide-react";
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

export default function SignupPage() {
  const router = useRouter();
  const { refreshSession } = useDemoSession();
  const [role, setRole] = useState<"donor" | "claimer">("claimer");
  const [name, setName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  const handleGoogleSignup = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?role=${role}`,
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
      setErrorMsg("Could not start Google sign-up.");
      setGoogleLoading(false);
    }
  };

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

  const inputCls =
    "w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/60 px-3.5 py-2.5 text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none";

  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="rounded-[28px] bg-[#3B1AF5] p-2.5 shadow-xl">
        <div className="fh-clay-card space-y-5 p-6 sm:p-8">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[#141B29]">
              Create Feeding Hand Account
            </h1>
            <p className="text-sm text-[#475569]">
              Choose your role first, then continue with Google or email.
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

          {verifyNotice ? (
            <div className="space-y-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-sm text-[#166534]">
              <div className="flex items-center gap-2 font-extrabold">
                <CheckCircle2 className="h-5 w-5" />
                <span>Verify Your Email</span>
              </div>
              <p>{verifyNotice}</p>
              <Link
                href="/login"
                className="fh-clay-btn-primary inline-flex min-h-[44px] items-center px-5 py-2 font-bold"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("donor")}
                  className={`flex flex-col items-start gap-1 rounded-2xl border-2 p-3.5 text-left transition-colors ${
                    role === "donor"
                      ? "border-[#3B1AF5] bg-[#EEF3FF] text-[#3B1AF5]"
                      : "border-[#DBE3F4] bg-white text-[#475569]"
                  }`}
                >
                  <HandHeart className="h-5 w-5" />
                  <span className="text-sm font-extrabold">Donor</span>
                  <span className="text-xs">Share surplus food</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("claimer")}
                  className={`flex flex-col items-start gap-1 rounded-2xl border-2 p-3.5 text-left transition-colors ${
                    role === "claimer"
                      ? "border-[#3B1AF5] bg-[#EEF3FF] text-[#3B1AF5]"
                      : "border-[#DBE3F4] bg-white text-[#475569]"
                  }`}
                >
                  <Users className="h-5 w-5" />
                  <span className="text-sm font-extrabold">Claimer</span>
                  <span className="text-xs">Reserve & collect food</span>
                </button>
              </div>

              <ClayButton
                type="button"
                variant="secondary"
                disabled={googleLoading || loading}
                onClick={() => void handleGoogleSignup()}
                className="w-full border border-[#DBE3F4] text-[#141B29]"
              >
                <GoogleGlyph />
                {googleLoading
                  ? "Redirecting to Google..."
                  : `Continue with Google as ${role}`}
              </ClayButton>

              <div className="relative flex items-center py-1">
                <div className="grow border-t border-[#DBE3F4]" />
                <span className="mx-3 shrink text-xs font-bold uppercase text-[#475569]">
                  or with email
                </span>
                <div className="grow border-t border-[#DBE3F4]" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#141B29]">
                    Full Name / Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. KES College Canteen or Aarav Mehta"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-[#141B29]">
                    Organisation / College / NGO (optional)
                  </label>
                  <input
                    type="text"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-[#141B29]">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-[#141B29]">
                    Password (min 8 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <ClayButton
                  type="submit"
                  variant="primary"
                  disabled={loading || googleLoading}
                  className="w-full"
                >
                  <UserPlus className="h-4 w-4" />
                  {loading ? "Creating Account..." : `Sign Up as ${role}`}
                </ClayButton>
              </form>
            </div>
          )}

          <div className="border-t border-[#EEF3FF] pt-4 text-center text-sm text-[#475569]">
            Already registered?{" "}
            <Link
              href="/login"
              className="font-bold text-[#3B1AF5] hover:underline"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
