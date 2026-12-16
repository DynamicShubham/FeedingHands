"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  XCircle,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { PickupQrCard } from "@/components/PickupQrCard";
import { RoleGuardBanner } from "@/components/RoleGuardBanner";
import { ClaimStatusBadge, DemoBadge } from "@/components/StatusBadges";
import { ClayBanner, ClayButton, ClayCard } from "@/components/ui/Clay";
import { formatDateTime } from "@/lib/format";
import type { EnrichedClaim } from "@/services/claims";

export default function ClaimerClaimsPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [claims, setClaims] = useState<EnrichedClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrMap, setQrMap] = useState<
    Record<string, { payload: string; expires_at: string }>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadClaims = useCallback(async () => {
    if (!account || account.role !== "claimer") return;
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
    void loadClaims();
  }, [loadClaims]);

  const handleIssueQr = async (claimId: string) => {
    setBusyId(claimId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/claims/${claimId}/qr`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setFeedback({ type: "error", text: json.error.message });
        return;
      }
      setQrMap((prev) => ({
        ...prev,
        [claimId]: {
          payload: json.data.qr_payload,
          expires_at: json.data.expires_at,
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReceipt = async (claimId: string) => {
    setBusyId(claimId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/claims/${claimId}/confirm`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setFeedback({ type: "error", text: json.error.message });
        return;
      }
      const updated = json.data.claim;
      setFeedback({
        type: "success",
        text:
          updated.status === "collected"
            ? "Receipt confirmed — your food rescue is marked Collected!"
            : "Receipt confirmed! Waiting for the donor to confirm handover.",
      });
      await loadClaims();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (claimId: string) => {
    if (
      !window.confirm(
        "Cancel this reservation? Your portions will be returned to the public feed."
      )
    ) {
      return;
    }
    setBusyId(claimId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/claims/${claimId}/cancel`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setFeedback({ type: "error", text: json.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text: "Reservation cancelled and portions returned to the feed.",
      });
      await loadClaims();
    } finally {
      setBusyId(null);
    }
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading demo session...
      </div>
    );
  }

  if (!account || account.role !== "claimer") {
    return <RoleGuardBanner requiredRole="claimer" />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/claimer"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#475569] hover:text-[#3B1AF5]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Food Feed
        </Link>
        <DemoBadge label={`Demo Claimer: ${account.name}`} />
      </div>

      <ClayBanner
        eyebrow="Pickup Passes"
        title="My Reservations & Pickup Codes"
        subtitle="Show your single-use QR code at pickup, then confirm food receipt after handover."
      />

      {feedback && (
        <ClayCard
          className={`flex items-start gap-2 border p-4 text-sm font-bold ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-[#166534]"
              : "border-red-300 bg-red-50 text-[#B91C1C]"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </ClayCard>
      )}

      {loading ? (
        <div className="py-8 text-center text-sm text-[#475569]">
          Loading reservations...
        </div>
      ) : claims.length === 0 ? (
        <ClayCard className="p-10 text-center space-y-3">
          <p className="text-base font-extrabold text-[#141B29]">
            Nothing reserved yet
          </p>
          <p className="text-sm text-[#475569]">
            Browse available surplus meals nearby and reserve the portions you
            need.
          </p>
          <Link
            href="/claimer"
            className="fh-clay-btn-primary inline-flex min-h-[44px] items-center px-5 py-2 text-sm font-bold"
          >
            Explore Available Food
          </Link>
        </ClayCard>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => {
            const qr = qrMap[claim.id];
            return (
              <ClayCard key={claim.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#141B29]">
                        {claim.listing.food_name}
                      </h2>
                      <ClaimStatusBadge status={claim.status} />
                    </div>
                    <p className="text-sm font-bold text-[#166534]">
                      Reserved: {claim.quantity} {claim.listing.unit} • From{" "}
                      {claim.listing.donor_name}
                    </p>
                  </div>

                  <span className="font-mono text-xs text-[#475569]">
                    Claim #{claim.id}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-[#475569]">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3B1AF5]" />
                    <span>{claim.listing.pickup_address}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                    <span>
                      Collect before{" "}
                      {formatDateTime(claim.listing.collection_deadline)}
                    </span>
                  </p>
                </div>

                {claim.status === "reserved" && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <ClayButton
                      type="button"
                      variant="primary"
                      disabled={busyId === claim.id}
                      onClick={() => void handleIssueQr(claim.id)}
                    >
                      <QrCode className="h-4 w-4" />
                      {qr ? "Reissue Pickup QR Code" : "Show Pickup QR Code"}
                    </ClayButton>

                    <button
                      type="button"
                      disabled={busyId === claim.id}
                      onClick={() => void handleCancel(claim.id)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-[#B91C1C] hover:bg-red-100 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel Reservation
                    </button>
                  </div>
                )}

                {claim.status === "reserved" && qr && (
                  <PickupQrCard
                    payload={qr.payload}
                    expiresAt={qr.expires_at}
                    regenerating={busyId === claim.id}
                    onRegenerate={() => void handleIssueQr(claim.id)}
                  />
                )}

                {claim.status === "pickup_pending" && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                    <p className="text-sm font-extrabold text-[#B45309]">
                      QR Verified — Confirmation Required to Complete Collection
                    </p>
                    <p className="text-xs text-[#475569]">
                      Donor handover:{" "}
                      <strong>
                        {claim.handover_confirmed_at
                          ? "Confirmed"
                          : "Waiting for donor"}
                      </strong>{" "}
                      • Your receipt:{" "}
                      <strong>
                        {claim.receipt_confirmed_at
                          ? "Confirmed"
                          : "Not confirmed yet"}
                      </strong>
                    </p>
                    {!claim.receipt_confirmed_at && (
                      <ClayButton
                        type="button"
                        variant="primary"
                        disabled={busyId === claim.id}
                        onClick={() => void handleConfirmReceipt(claim.id)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Food Receipt
                      </ClayButton>
                    )}
                  </div>
                )}

                {claim.status === "collected" && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-[#166534]">
                    Handover and receipt both confirmed on{" "}
                    {formatDateTime(claim.updated_at)}. Thank you for rescuing
                    surplus food!
                  </div>
                )}
              </ClayCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
