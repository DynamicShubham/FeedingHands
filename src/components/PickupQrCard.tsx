"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, RefreshCw, ShieldAlert } from "lucide-react";

export function PickupQrCard({
  payload,
  expiresAt,
  onRegenerate,
  regenerating,
}: {
  payload: string;
  expiresAt: string;
  onRegenerate: () => void;
  regenerating: boolean;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000))
  );

  useEffect(() => {
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: "#1C1917", light: "#FFFFFF" },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(null));
  }, [payload]);

  useEffect(() => {
    const update = () => {
      setSecondsLeft(
        Math.max(0, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000))
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-xl border border-[#166534]/30 bg-[#FAFAF7] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#166534]">
          Single-Use Pickup QR Credential
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            secondsLeft > 0
              ? "bg-emerald-100 text-[#166534]"
              : "bg-red-100 text-[#B91C1C]"
          }`}
        >
          {secondsLeft > 0
            ? `Expires in ${mins}:${String(secs).padStart(2, "0")}`
            : "Code expired — issue a new one"}
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="flex h-[200px] w-[200px] shrink-0 items-center justify-center rounded-xl border border-[#D6D3D1] bg-white p-2 shadow-sm">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt="Pickup QR Code"
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs text-[#57534E]">Generating QR...</span>
          )}
        </div>

        <div className="flex-1 space-y-3 text-sm">
          <div>
            <p className="font-semibold text-[#1C1917]">Pickup Instructions</p>
            <ol className="mt-1 list-decimal space-y-1 pl-4 text-xs text-[#57534E]">
              <li>Go to the donor pickup point before the deadline.</li>
              <li>
                Show this QR code (or share the manual code below) to the donor.
              </li>
              <li>
                After the donor confirms handover, tap{" "}
                <strong>Confirm Receipt</strong> on this screen.
              </li>
            </ol>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-[#57534E]">
              Manual Code Fallback
            </p>
            <div className="flex items-center gap-2">
              <code className="block flex-1 overflow-x-auto rounded-lg border border-[#D6D3D1] bg-white px-2.5 py-2 font-mono text-xs text-[#1C1917]">
                {payload}
              </code>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg border border-[#D6D3D1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-stone-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#166534]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] text-[#57534E]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
              Demo Mode simulation credential (SHA-256 single-use on server)
            </span>
            <button
              type="button"
              disabled={regenerating}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Get new code
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
