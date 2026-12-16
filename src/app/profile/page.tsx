"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, UserCheck } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { DemoBadge } from "@/components/StatusBadges";
import type { VerificationRequest } from "@/types/domain";

export default function ProfilePage() {
  const { account, loading: sessionLoading, refreshSession } = useDemoSession();
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [verifType, setVerifType] = useState<"organisation" | "student" | "ngo">(
    "organisation"
  );
  const [verifNotes, setVerifNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [submittingVerif, setSubmittingVerif] = useState(false);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const loadProfile = useCallback(async () => {
    if (!account) return;
    const res = await fetch("/api/profile", { cache: "no-store" });
    const json = await res.json();
    if (json.success) {
      setName(json.data.profile.name || "");
      setOrg(json.data.profile.organisation_name || "");
      setPhone(json.data.profile.contact_phone || "");
      setVerifications(json.data.verifications || []);
    }
  }, [account]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          organisation_name: org,
          contact_phone: phone,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setMessage({ tone: "error", text: json.error.message });
        return;
      }
      await refreshSession();
      setMessage({ tone: "success", text: "Profile contact details saved." });
    } finally {
      setSaving(false);
    }
  };

  const handleRequestVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmittingVerif(true);
    try {
      const res = await fetch("/api/verifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verification_type: verifType,
          details: { notes: verifNotes, organisation_name: org },
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setMessage({ tone: "error", text: json.error.message });
        return;
      }
      setVerifNotes("");
      setMessage({
        tone: "success",
        text: "Verification request submitted for admin review.",
      });
      await loadProfile();
    } finally {
      setSubmittingVerif(false);
    }
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#57534E]">
        Loading profile...
      </div>
    );
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-[#57534E]">
        Sign in or choose a Demo account from the top bar to view your profile.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">Profile & Trust</h1>
          <p className="text-sm text-[#57534E]">
            Manage your contact information. Role and verification status are
            read-only.
          </p>
        </div>
        <DemoBadge label={account.badge_label} />
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            message.tone === "success"
              ? "border-emerald-300 bg-emerald-50 text-[#166534]"
              : "border-red-300 bg-red-50 text-[#B91C1C]"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Read-only Role & Verification Status */}
      <div className="grid gap-4 rounded-xl border border-[#D6D3D1] bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-[#57534E]">Account Role</p>
          <p className="mt-1 flex items-center gap-1.5 font-bold uppercase text-[#1C1917]">
            <UserCheck className="h-4 w-4 text-[#166534]" />
            {account.role}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#57534E]">
            Verification Level
          </p>
          <p className="mt-1 flex items-center gap-1.5 font-bold text-[#166534]">
            <ShieldCheck className="h-4 w-4" />
            {account.verification_status}
          </p>
        </div>
      </div>

      {/* Editable Contact Details */}
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-bold text-[#1C1917]">Contact Details</h2>
        <div>
          <label className="mb-1 block text-sm font-medium text-[#1C1917]">
            Display Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2 text-[#1C1917] focus:border-[#166534] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-[#1C1917]">
            Organisation / Canteen / NGO Name
          </label>
          <input
            type="text"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2 text-[#1C1917] focus:border-[#166534] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-[#1C1917]">
            Contact Phone
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2 text-[#1C1917] focus:border-[#166534] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Request Organisation Verification */}
      {(account.role === "donor" || account.role === "claimer") && (
        <form
          onSubmit={handleRequestVerification}
          className="rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-[#1C1917]">
            Organisation / Student Verification Review
          </h2>
          <p className="text-xs text-[#57534E]">
            Submit organisation details for manual admin review (no identity
            documents are uploaded in the MVP).
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                Verification Type
              </label>
              <select
                value={verifType}
                onChange={(e) =>
                  setVerifType(
                    e.target.value as "organisation" | "student" | "ngo"
                  )
                }
                className="w-full rounded-lg border border-[#D6D3D1] bg-white px-3 py-2 text-sm"
              >
                <option value="organisation">Canteen / Restaurant</option>
                <option value="ngo">Registered NGO</option>
                <option value="student">Student / Campus Group</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                Reference Note
              </label>
              <input
                type="text"
                value={verifNotes}
                onChange={(e) => setVerifNotes(e.target.value)}
                placeholder="Campus building or registration ref"
                className="w-full rounded-lg border border-[#D6D3D1] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingVerif}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#166534] px-4 py-2 text-sm font-semibold text-[#166534] hover:bg-emerald-50 disabled:opacity-50"
          >
            {submittingVerif ? "Submitting..." : "Request Admin Review"}
          </button>

          {verifications.length > 0 && (
            <ul className="divide-y divide-stone-100 border-t border-stone-100 pt-3 text-sm">
              {verifications.map((v) => (
                <li
                  key={v.id}
                  className="flex items-center justify-between py-2"
                >
                  <span>
                    <strong>{v.verification_type}</strong> — {v.status}
                  </span>
                  {v.note && (
                    <span className="text-xs text-[#57534E]">{v.note}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </form>
      )}
    </div>
  );
}
