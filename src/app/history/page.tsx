"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Flag } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { ClaimStatusBadge } from "@/components/StatusBadges";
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
      <div className="py-12 text-center text-sm text-[#57534E]">Loading...</div>
    );
  }

  if (!account) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-[#57534E]">
        Choose a Demo account or sign in to view your activity history.
      </div>
    );
  }

  const filtered = claims.filter(
    (c) => statusFilter === "all" || c.status === statusFilter
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">Activity History</h1>
          <p className="text-sm text-[#57534E]">
            Track past and current claims for {account.name} ({account.role}).
          </p>
        </div>

        <select
          aria-label="Filter history by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#D6D3D1] bg-white px-3 py-2 text-sm font-medium"
        >
          <option value="all">All Statuses</option>
          <option value="reserved">Reserved</option>
          <option value="pickup_pending">Awaiting Confirmation</option>
          <option value="collected">Collected</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-[#166534]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {reportTarget && (
        <form
          onSubmit={handleReportSubmit}
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 font-bold text-[#B45309]">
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
            className="w-full rounded-lg border border-[#D6D3D1] bg-white p-2.5 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#B45309] px-4 py-2 text-xs font-semibold text-white"
            >
              Submit Report
            </button>
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className="rounded-lg border border-[#D6D3D1] bg-white px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#57534E]">Loading activity...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D6D3D1] bg-white p-8 text-center text-sm text-[#57534E]">
          No past activity matching this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6D3D1] bg-white p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#1C1917]">
                    {c.listing.food_name}
                  </span>
                  <ClaimStatusBadge status={c.status} />
                </div>
                <p className="text-xs text-[#57534E]">
                  {c.quantity} {c.listing.unit} • Claimer: {c.claimer_name} •{" "}
                  {formatDateTime(c.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(c)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D6D3D1] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:bg-stone-50"
              >
                <Flag className="h-3.5 w-3.5" />
                Report Issue
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
