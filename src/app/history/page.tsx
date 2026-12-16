"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Flag } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { ClaimStatusBadge } from "@/components/StatusBadges";
import { ClayBanner, ClayButton, ClayCard } from "@/components/ui/Clay";
import { formatDateTime } from "@/lib/format";
import type { EnrichedClaim } from "@/services/claims";

export default function HistoryPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [claims, setClaims] = useState<EnrichedClaim[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [reportTarget, setReportTarget] = useState<EnrichedClaim | null>(null);
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!account) return;
    setLoading(true);
    try {
      const res = await fetch("/api/claims", { cache: "no-store" });
      const json = await res.json();
      if (json.success) setClaims(json.data.claims);
    } finally {
      setLoading(false);
    }
  }, [account]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listing_id: reportTarget.listing_id,
        claim_id: reportTarget.id,
        reason,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setFeedback("Report submitted for admin review.");
      setReportTarget(null);
      setReason("");
    } else {
      setFeedback(json.error?.message || "Failed to submit report.");
    }
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">Loading...</div>
    );
  }

  if (!account) {
    return (
      <ClayCard className="mx-auto max-w-lg text-center text-sm text-[#475569]">
        Choose a Demo account or sign in to view your activity history.
      </ClayCard>
    );
  }

  const filtered = claims.filter(
    (c) => statusFilter === "all" || c.status === statusFilter
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <ClayBanner
        eyebrow="Activity Log"
        title="Activity History"
        subtitle={`Track past and current claims for ${account.name} (${account.role}).`}
        actions={
          <select
            aria-label="Filter history by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-white bg-white px-3.5 py-2 text-sm font-bold text-[#141B29]"
          >
            <option value="all">All Statuses</option>
            <option value="reserved">Reserved</option>
            <option value="pickup_pending">Awaiting Confirmation</option>
            <option value="collected">Collected</option>
            <option value="cancelled">Cancelled</option>
            <option value="expired">Expired</option>
          </select>
        }
      />

      {feedback && (
        <ClayCard className="flex items-center gap-2 border border-emerald-300 bg-emerald-50 p-3 text-sm font-bold text-[#166534]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </ClayCard>
      )}

      {reportTarget && (
        <form onSubmit={handleReportSubmit}>
          <ClayCard className="border border-amber-300 bg-amber-50 p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-[#B45309]">
              <AlertTriangle className="h-4 w-4" />
              <span>Report Problem — {reportTarget.listing.food_name}</span>
            </div>
            <textarea
              required
              minLength={5}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe what went wrong (no-show, mismatch, safety concern)..."
              className="w-full rounded-xl border border-[#DBE3F4] bg-white p-3 text-sm"
            />
            <div className="flex gap-2">
              <ClayButton type="submit" variant="primary">
                Submit Report
              </ClayButton>
              <ClayButton
                type="button"
                variant="secondary"
                onClick={() => setReportTarget(null)}
              >
                Cancel
              </ClayButton>
            </div>
          </ClayCard>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#475569]">Loading activity...</p>
      ) : filtered.length === 0 ? (
        <ClayCard className="p-8 text-center text-sm text-[#475569]">
          No past activity matching this filter.
        </ClayCard>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <ClayCard
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-[#141B29]">
                    {c.listing.food_name}
                  </span>
                  <ClaimStatusBadge status={c.status} />
                </div>
                <p className="text-xs text-[#475569]">
                  {c.quantity} {c.listing.unit} • Claimer: {c.claimer_name} •{" "}
                  {formatDateTime(c.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(c)}
                className="fh-clay-btn-secondary inline-flex items-center gap-1 border border-[#DBE3F4] px-3 py-1.5 text-xs font-bold text-[#475569]"
              >
                <Flag className="h-3.5 w-3.5 text-[#B45309]" />
                Report Issue
              </button>
            </ClayCard>
          ))}
        </div>
      )}
    </div>
  );
}
