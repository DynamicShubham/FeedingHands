"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck, UserCheck } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { DemoBadge } from "@/components/StatusBadges";
import { ClayBanner, ClayButton, ClayCard } from "@/components/ui/Clay";
import type { VerificationRequest } from "@/types/domain";

export default function ProfilePage() {
  const { account, loading: sessionLoading, refreshSession } = useDemoSession();
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [verifType, setVerifType] = useState<
    "organisation" | "student" | "ngo"
  >("organisation");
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
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading profile...
      </div>
    );
  }

  if (!account) {
    return (
      <ClayCard className="mx-auto max-w-lg text-center text-sm text-[#475569]">
        Sign in or choose a Demo account from the top bar to view your profile.
      </ClayCard>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/60 px-3.5 py-2.5 text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none";

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <ClayBanner
        eyebrow="Account Settings"
        badge={<DemoBadge label={account.badge_label} />}
        title="Profile & Trust"
        subtitle="Manage your contact information. Role and verification status are read-only."
      />

      {message && (
        <ClayCard
          className={`border px-4 py-3 text-sm font-bold ${
            message.tone === "success"
              ? "border-emerald-300 bg-emerald-50 text-[#166534]"
              : "border-red-300 bg-red-50 text-[#B91C1C]"
          }`}
        >
          {message.text}
        </ClayCard>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ClayCard className="p-5">
          <p className="text-xs font-bold text-[#475569]">Account Role</p>
          <p className="mt-1 flex items-center gap-1.5 font-extrabold uppercase text-[#141B29]">
            <UserCheck className="h-4 w-4 text-[#3B1AF5]" />
            {account.role}
          </p>
        </ClayCard>
        <ClayCard className="p-5">
          <p className="text-xs font-bold text-[#475569]">Verification Level</p>
          <p className="mt-1 flex items-center gap-1.5 font-extrabold text-[#166534]">
            <ShieldCheck className="h-4 w-4" />
            {account.verification_status}
          </p>
        </ClayCard>
      </div>

      <form onSubmit={handleSave}>
        <ClayCard className="space-y-4">
          <h2 className="text-lg font-extrabold text-[#141B29]">
            Contact Details
          </h2>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#141B29]">
              Display Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#141B29]">
              Organisation / Canteen / NGO Name
            </label>
            <input
              type="text"
              value={org}
              onChange={(e) => setOrg(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-[#141B29]">
              Contact Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 ..."
              className={inputCls}
            />
          </div>
          <ClayButton type="submit" variant="primary" disabled={saving}>
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile"}
          </ClayButton>
        </ClayCard>
      </form>

      {(account.role === "donor" || account.role === "claimer") && (
        <form onSubmit={handleRequestVerification}>
          <ClayCard className="space-y-4">
            <h2 className="text-lg font-extrabold text-[#141B29]">
              Organisation / Student Verification Review
            </h2>
            <p className="text-xs text-[#475569]">
              Submit organisation details for manual admin review (no identity
              documents are uploaded in the MVP).
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#141B29]">
                  Verification Type
                </label>
                <select
                  value={verifType}
                  onChange={(e) =>
                    setVerifType(
                      e.target.value as "organisation" | "student" | "ngo"
                    )
                  }
                  className={inputCls}
                >
                  <option value="organisation">Canteen / Restaurant</option>
                  <option value="ngo">Registered NGO</option>
                  <option value="student">Student / Campus Group</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-[#141B29]">
                  Reference Note
                </label>
                <input
                  type="text"
                  value={verifNotes}
                  onChange={(e) => setVerifNotes(e.target.value)}
                  placeholder="Campus building or registration ref"
                  className={inputCls}
                />
              </div>
            </div>

            <ClayButton
              type="submit"
              variant="secondary"
              disabled={submittingVerif}
              className="border border-[#DBE3F4]"
            >
              {submittingVerif ? "Submitting..." : "Request Admin Review"}
            </ClayButton>

            {verifications.length > 0 && (
              <ul className="divide-y divide-[#EEF3FF] border-t border-[#EEF3FF] pt-3 text-sm">
                {verifications.map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center justify-between py-2"
                  >
                    <span>
                      <strong>{v.verification_type}</strong> — {v.status}
                    </span>
                    {v.note && (
                      <span className="text-xs text-[#475569]">{v.note}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </ClayCard>
        </form>
      )}
    </div>
  );
}
