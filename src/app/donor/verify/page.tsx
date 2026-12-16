"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { RoleGuardBanner } from "@/components/RoleGuardBanner";
import { ClaimStatusBadge } from "@/components/StatusBadges";
import { ClayBanner, ClayButton, ClayCard } from "@/components/ui/Clay";
import type { EnrichedClaim } from "@/services/claims";
import type { Claim, Listing } from "@/types/domain";

export default function DonorVerifyPage() {
  const { account, loading: sessionLoading } = useDemoSession();
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifiedData, setVerifiedData] = useState<{
    claim: Claim;
    listing: Listing;
    message: string;
  } | null>(null);
  const [pendingClaims, setPendingClaims] = useState<EnrichedClaim[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const stopCamera = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore stop/clear errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const loadClaims = useCallback(async () => {
    if (!account || account.role !== "donor") return;
    const res = await fetch("/api/claims", { cache: "no-store" });
    const json = await res.json();
    if (json.success) {
      setPendingClaims(
        (json.data.claims as EnrichedClaim[]).filter(
          (c) => c.status === "pickup_pending" || c.status === "reserved"
        )
      );
    }
  }, [account]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setVerifiedData(null);
    setVerifying(true);
    try {
      const res = await fetch("/api/claims/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Verification failed.");
        return;
      }
      setVerifiedData(json.data);
      setCode("");
      await loadClaims();
    } finally {
      setVerifying(false);
    }
  };

  const handleConfirmHandover = async (claimId: string) => {
    setConfirmingId(claimId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/claims/${claimId}/confirm`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Handover confirmation failed.");
        return;
      }
      const updated: Claim = json.data.claim;
      if (verifiedData && verifiedData.claim.id === updated.id) {
        setVerifiedData({
          ...verifiedData,
          claim: updated,
          message:
            updated.status === "collected"
              ? "Handover and claimer receipt both confirmed — collection complete!"
              : "Handover confirmed! Waiting for the claimer to confirm receipt on their screen.",
        });
      }
      await loadClaims();
    } finally {
      setConfirmingId(null);
    }
  };

  const tryCameraScan = async () => {
    setErrorMsg(null);
    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setErrorMsg(
        "Camera access is unavailable in this browser. Please paste the pickup code below."
      );
      return;
    }

    setCameraActive(true);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("fh-qr-reader");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          setCode(decodedText.trim());
          await stopCamera();
        },
        () => {}
      );
    } catch {
      await stopCamera();
      setErrorMsg(
        "Camera access was denied or unavailable. Please paste the claimer's pickup code manually."
      );
    }
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#475569]">
        Loading demo session...
      </div>
    );
  }

  if (!account || account.role !== "donor") {
    return <RoleGuardBanner requiredRole="donor" />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <Link
        href="/donor"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#475569] hover:text-[#3B1AF5]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Donor Dashboard
      </Link>

      <ClayBanner
        eyebrow="Counter Verification"
        title="Verify Pickup Credential"
        subtitle="Scan or paste the claimer's single-use pickup code. Scanning consumes the token, then requires your explicit Confirm Handover."
      />

      <form onSubmit={handleVerify}>
        <ClayCard className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="pickup-code-input"
              className="text-sm font-extrabold text-[#141B29]"
            >
              Claimer Pickup Code
            </label>
            <ClayButton
              type="button"
              variant="secondary"
              onClick={() =>
                cameraActive ? void stopCamera() : void tryCameraScan()
              }
              className="min-h-[38px] border border-[#DBE3F4] px-3 py-1.5 text-xs"
            >
              <Camera className="h-3.5 w-3.5 text-[#3B1AF5]" />
              {cameraActive ? "Stop Camera" : "Scan with Camera"}
            </ClayButton>
          </div>

          <div
            id="fh-qr-reader"
            className={
              cameraActive
                ? "overflow-hidden rounded-2xl border border-[#DBE3F4]"
                : "hidden"
            }
          />

          <input
            id="pickup-code-input"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste code starting with fh1...."
            className="w-full rounded-xl border border-[#DBE3F4] bg-[#F4F6FF]/70 px-3.5 py-3 font-mono text-sm text-[#141B29] focus:border-[#3B1AF5] focus:bg-white focus:outline-none"
          />

          <ClayButton
            type="submit"
            variant="primary"
            disabled={verifying || code.trim().length < 5}
            className="w-full"
          >
            <QrCode className="h-4 w-4" />
            {verifying ? "Verifying Credential..." : "Verify Pickup Code"}
          </ClayButton>
        </ClayCard>
      </form>

      {errorMsg && (
        <ClayCard className="flex items-start gap-2 border border-red-300 bg-red-50 p-4 text-sm font-bold text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-extrabold">Pickup Credential Rejected</p>
            <p className="font-medium">{errorMsg}</p>
          </div>
        </ClayCard>
      )}

      {verifiedData && (
        <ClayCard className="border-2 border-[#3B1AF5] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#3B1AF5]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-lg font-extrabold">Pickup Code Verified</h2>
            </div>
            <ClaimStatusBadge status={verifiedData.claim.status} />
          </div>

          <p className="text-sm text-[#475569]">{verifiedData.message}</p>

          <div className="grid gap-3 rounded-2xl border border-[#DBE3F4] bg-[#F4F6FF] p-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#475569]">Claimer</p>
              <p className="font-extrabold text-[#141B29]">
                {verifiedData.claim.claimer_name}
              </p>
              <p className="text-xs text-[#475569]">
                {verifiedData.claim.claimer_organisation}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475569]">Food Listing</p>
              <p className="font-extrabold text-[#141B29]">
                {verifiedData.listing.food_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475569]">Portions to Hand Over</p>
              <p className="text-lg font-extrabold text-[#166534]">
                {verifiedData.claim.quantity} {verifiedData.listing.unit}
              </p>
            </div>
          </div>

          {!verifiedData.claim.handover_confirmed_at ? (
            <ClayButton
              type="button"
              variant="primary"
              disabled={confirmingId === verifiedData.claim.id}
              onClick={() => void handleConfirmHandover(verifiedData.claim.id)}
              className="w-full"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Handover
            </ClayButton>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-bold text-[#166534]">
              Handover confirmed by you.{" "}
              {verifiedData.claim.receipt_confirmed_at
                ? "Claimer receipt also confirmed — collection is complete!"
                : "Ask the claimer to tap 'Confirm Food Receipt' on their reservation screen to complete collection."}
            </div>
          )}
        </ClayCard>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#141B29]">
          Active & Awaiting Handover Claims ({pendingClaims.length})
        </h2>
        {pendingClaims.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No pending claims on your listings right now.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingClaims.map((c) => (
              <ClayCard
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="space-y-0.5 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#141B29]">
                      {c.claimer_name}
                    </span>
                    <ClaimStatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-[#475569]">
                    {c.quantity} {c.listing.unit} of {c.listing.food_name}
                  </p>
                </div>

                {c.status === "pickup_pending" && !c.handover_confirmed_at && (
                  <ClayButton
                    type="button"
                    variant="primary"
                    disabled={confirmingId === c.id}
                    onClick={() => void handleConfirmHandover(c.id)}
                    className="min-h-[40px] px-3.5 py-2 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Handover
                  </ClayButton>
                )}
              </ClayCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
