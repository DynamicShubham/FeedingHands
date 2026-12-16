"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, Flag, ShieldAlert, XCircle } from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { formatDateTime } from "@/lib/format";
import type { AuditEvent, ReportRecord, VerificationRequest } from "@/types/domain";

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
      <div className="py-12 text-center text-sm text-[#57534E]">Loading...</div>
    );
  }

  if (!account || account.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-[#B91C1C]">
        <div className="flex items-center gap-2 font-bold">
          <ShieldAlert className="h-5 w-5" />
          <span>403 Forbidden — Admin Role Required</span>
        </div>
        <p className="mt-2">
          Admin accounts cannot be self-assigned or selected in Demo Mode. Sign
          in with an operator-provisioned admin account to access verification
          queues, reports, and audit logs.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917] sm:text-3xl">
          Admin Moderation & Audit
        </h1>
        <p className="text-sm text-[#57534E]">
          Review organisation verification requests, resolve reports, and
          inspect append-only audit logs.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-[#166534]">
          {feedback}
        </div>
      )}

      {/* Verifications */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1C1917]">
          Verification Queue ({verifications.length})
        </h2>
        {verifications.length === 0 ? (
          <p className="text-sm text-[#57534E]">Queue clear.</p>
        ) : (
          <div className="space-y-3">
            {verifications.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-[#D6D3D1] bg-white p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#1C1917]">
                    {v.user_name} ({v.user_role}) — {v.verification_type}
                  </span>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold">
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
                      className="min-w-[220px] flex-1 rounded-lg border border-[#D6D3D1] px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void decideVerification(v.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void decideVerification(v.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reports */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#1C1917]">
          <Flag className="h-4 w-4 text-[#B45309]" />
          Reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="text-sm text-[#57534E]">No open reports.</p>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6D3D1] bg-white p-4"
              >
                <div className="text-sm">
                  <p className="font-semibold text-[#1C1917]">{r.reason}</p>
                  <p className="text-xs text-[#57534E]">
                    Reported by {r.reporter_name} • {r.status}
                  </p>
                </div>
                {r.status === "open" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void decideReport(r.id, "resolved")}
                      className="rounded-lg bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => void decideReport(r.id, "dismissed")}
                      className="rounded-lg border border-[#D6D3D1] px-3 py-1.5 text-xs font-medium"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Audit Log */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#1C1917]">
          <FileText className="h-4 w-4 text-[#166534]" />
          Audit Log ({auditLogs.length})
        </h2>
        <div className="rounded-xl border border-[#D6D3D1] bg-white p-4">
          <ul className="divide-y divide-stone-100 text-xs">
            {auditLogs.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span className="font-mono text-[#1C1917]">
                  {ev.action} ({ev.entity_type}:{ev.entity_id})
                </span>
                <span className="text-[#57534E]">
                  {formatDateTime(ev.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
