"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, Flag, ShieldAlert, XCircle } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { ClayBanner, ClayCard } from "@/components/ui/Clay";
import { formatDateTime } from "@/lib/format";
import type {
  AuditEvent,
  ReportRecord,
  VerificationRequest,
} from "@/types/domain";

export default function AdminDashboardPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!account || account.role !== "admin") return;
    const [vRes, rRes, aRes] = await Promise.all([
      fetch("/api/admin/verifications", { cache: "no-store" }),
      fetch("/api/admin/reports", { cache: "no-store" }),
      fetch("/api/admin/audit-logs", { cache: "no-store" }),
    ]);
    const [vJson, rJson, aJson] = await Promise.all([
      vRes.json(),
      rRes.json(),
      aRes.json(),
    ]);
    if (vJson.success) setVerifications(vJson.data.verifications);
    if (rJson.success) setReports(rJson.data.reports);
    if (aJson.success) setAuditLogs(aJson.data.audit_logs);
  }, [account]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const decideVerification = async (
    id: string,
    status: "approved" | "rejected"
  ) => {
    setFeedback(null);
    const res = await fetch(`/api/admin/verifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, note: notes[id] || undefined }),
    });
    const json = await res.json();
    if (!json.success) {
      setFeedback(json.error?.message || "Failed to review verification.");
      return;
    }
    setFeedback(`Verification ${status}.`);
    await loadAdminData();
  };

  const decideReport = async (id: string, status: "resolved" | "dismissed") => {
    setFeedback(null);
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!json.success) {
      setFeedback(json.error?.message || "Failed to update report.");
      return;
    }
    setFeedback(`Report ${status}.`);
    await loadAdminData();
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">Loading...</div>
    );
  }

  if (!account || account.role !== "admin") {
    return (
      <ClayCard className="mx-auto max-w-xl border border-red-200 bg-red-50 p-6 text-sm text-[#B91C1C]">
        <div className="flex items-center gap-2 font-extrabold">
          <ShieldAlert className="h-5 w-5" />
          <span>403 Forbidden — Admin Role Required</span>
        </div>
        <p className="mt-2 font-medium">
          Admin accounts cannot be self-assigned or selected in Demo Mode. Sign
          in with an operator-provisioned admin account to access verification
          queues, reports, and audit logs.
        </p>
      </ClayCard>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <ClayBanner
        eyebrow="Operations"
        title="Admin Moderation & Audit"
        subtitle="Review organisation verification requests, resolve reports, and inspect append-only audit logs."
      />

      {feedback && (
        <ClayCard className="border border-emerald-300 bg-emerald-50 p-3 text-sm font-bold text-[#166534]">
          {feedback}
        </ClayCard>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#141B29]">
          Verification Queue ({verifications.length})
        </h2>
        {verifications.length === 0 ? (
          <ClayCard className="p-5 text-sm text-[#475569]">
            Queue clear.
          </ClayCard>
        ) : (
          <div className="space-y-3">
            {verifications.map((v) => (
              <ClayCard key={v.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-[#141B29]">
                    {v.user_name} ({v.user_role}) — {v.verification_type}
                  </span>
                  <span className="rounded-full bg-[#EEF3FF] px-3 py-0.5 text-xs font-bold text-[#3B1AF5]">
                    {v.status}
                  </span>
                </div>
                {v.status === "pending" && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Reviewer note (required if rejecting)"
                      value={notes[v.id] || ""}
                      onChange={(e) =>
                        setNotes({ ...notes, [v.id]: e.target.value })
                      }
                      className="min-w-[220px] flex-1 rounded-xl border border-[#DBE3F4] px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void decideVerification(v.id, "approved")}
                      className="fh-clay-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void decideVerification(v.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#B91C1C] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </ClayCard>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#141B29]">
          <Flag className="h-4 w-4 text-[#B45309]" />
          Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <ClayCard className="p-5 text-sm text-[#475569]">
            No open reports.
          </ClayCard>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <ClayCard
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="text-sm">
                  <p className="font-bold text-[#141B29]">{r.reason}</p>
                  <p className="text-xs text-[#475569]">
                    Reported by {r.reporter_name} • {r.status}
                  </p>
                </div>
                {r.status === "open" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void decideReport(r.id, "resolved")}
                      className="fh-clay-btn-primary px-3 py-1.5 text-xs font-bold"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => void decideReport(r.id, "dismissed")}
                      className="fh-clay-btn-secondary border border-[#DBE3F4] px-3 py-1.5 text-xs font-bold"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </ClayCard>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#141B29]">
          <FileText className="h-4 w-4 text-[#3B1AF5]" />
          Audit Log ({auditLogs.length})
        </h2>
        <ClayCard className="p-4">
          <ul className="divide-y divide-[#EEF3FF] text-xs">
            {auditLogs.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span className="font-mono text-[#141B29]">
                  {ev.action} ({ev.entity_type}:{ev.entity_id})
                </span>
                <span className="text-[#475569]">
                  {formatDateTime(ev.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </ClayCard>
      </section>
    </div>
  );
}
