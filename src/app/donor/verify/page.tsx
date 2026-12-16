"use client";

import React, { useCallback, useEffect, useState } from "react";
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
      !("BarcodeDetector" in window) ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setErrorMsg(
        "Live browser QR camera scanning is not supported in this browser. Please paste the pickup code below."
      );
      return;
    }

    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      // Stop immediately if user closes or after 12s; simple detector loop
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      // @ts-expect-error BarcodeDetector is experimental in standard DOM lib
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      let attempts = 0;
      const timer = setInterval(async () => {
        attempts += 1;
        try {
          const codes = await detector.detect(video);
          if (codes.length > 0 && codes[0].rawValue) {
            setCode(codes[0].rawValue);
            clearInterval(timer);
            stream.getTracks().forEach((t) => t.stop());
            setCameraActive(false);
          } else if (attempts > 25) {
            clearInterval(timer);
            stream.getTracks().forEach((t) => t.stop());
            setCameraActive(false);
          }
        } catch {
          clearInterval(timer);
          stream.getTracks().forEach((t) => t.stop());
          setCameraActive(false);
        }
      }, 400);
    } catch {
      setCameraActive(false);
      setErrorMsg(
        "Camera access was denied or unavailable. Please paste the claimer's pickup code manually."
      );
    }
  };

  if (sessionLoading) {
    return (
      <div className="py-12 text-center text-sm text-[#57534E]">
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
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Donor Dashboard
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-[#1C1917] sm:text-3xl">
          Verify Pickup Credential
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Scan or paste the claimer&apos;s pickup code. Scanning verifies and
          consumes the single-use token, then requires your explicit{" "}
          <strong>Confirm Handover</strong> action.
        </p>
      </div>

      {/* Verify Form */}
      <form
        onSubmit={handleVerify}
        className="rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="pickup-code-input"
            className="text-sm font-semibold text-[#1C1917]"
          >
            Claimer Pickup Code
          </label>
          <button
            type="button"
            onClick={() => void tryCameraScan()}
            disabled={cameraActive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6D3D1] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-stone-50"
          >
            <Camera className="h-3.5 w-3.5" />
            {cameraActive ? "Scanning..." : "Scan with Camera"}
          </button>
        </div>

        <input
          id="pickup-code-input"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste code starting with fh1...."
          className="w-full rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] px-3 py-3 font-mono text-sm text-[#1C1917] focus:border-[#166534] focus:outline-none"
        />

        <button
          type="submit"
          disabled={verifying || code.trim().length < 5}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
        >
          <QrCode className="h-4 w-4" />
          {verifying ? "Verifying Credential..." : "Verify Pickup Code"}
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-[#B91C1C]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Pickup Credential Rejected</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      {verifiedData && (
        <div className="rounded-xl border-2 border-[#166534] bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#166534]">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-lg font-bold">Pickup Code Verified</h2>
            </div>
            <ClaimStatusBadge status={verifiedData.claim.status} />
          </div>

          <p className="text-sm text-[#57534E]">{verifiedData.message}</p>

          <div className="grid gap-3 rounded-xl border border-stone-200 bg-[#FAFAF7] p-4 sm:grid-cols-3 text-sm">
            <div>
              <p className="text-xs text-[#57534E]">Claimer</p>
              <p className="font-semibold text-[#1C1917]">
                {verifiedData.claim.claimer_name}
              </p>
              <p className="text-xs text-[#57534E]">
                {verifiedData.claim.claimer_organisation}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Food Listing</p>
              <p className="font-semibold text-[#1C1917]">
                {verifiedData.listing.food_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#57534E]">Portions to Hand Over</p>
              <p className="text-lg font-bold text-[#166534]">
                {verifiedData.claim.quantity} {verifiedData.listing.unit}
              </p>
            </div>
          </div>

          {!verifiedData.claim.handover_confirmed_at ? (
            <button
              type="button"
              disabled={confirmingId === verifiedData.claim.id}
              onClick={() => void handleConfirmHandover(verifiedData.claim.id)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Handover
            </button>
          ) : (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-[#166534]">
              Handover confirmed by you.{" "}
              {verifiedData.claim.receipt_confirmed_at
                ? "Claimer receipt also confirmed — collection is complete!"
                : "Ask the claimer to tap 'Confirm Receipt' on their reservation screen to complete collection."}
            </div>
          )}
        </div>
      )}

      {/* Pending pickups list */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#1C1917]">
          Active & Awaiting Handover Claims ({pendingClaims.length})
        </h2>
        {pendingClaims.length === 0 ? (
          <p className="text-sm text-[#57534E]">
            No pending claims on your listings right now.
          </p>
        ) : (
          <div className="space-y-2">
            {pendingClaims.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6D3D1] bg-white p-4"
              >
                <div className="space-y-0.5 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#1C1917]">
                      {c.claimer_name}
                    </span>
                    <ClaimStatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-[#57534E]">
                    {c.quantity} {c.listing.unit} of {c.listing.food_name}
                  </p>
                </div>

                {c.status === "pickup_pending" && !c.handover_confirmed_at && (
                  <button
                    type="button"
                    disabled={confirmingId === c.id}
                    onClick={() => void handleConfirmHandover(c.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Handover
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
