"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Info,
  MapPin,
  Send,
  Sparkles,
} from "lucide-react";
import { useDemoSession } from "@/components/DemoSessionProvider";
import { RoleGuardBanner } from "@/components/RoleGuardBanner";
import { toLocalDateTimeInputValue } from "@/lib/format";
import type { AllergenStatus, FoodType, Listing } from "@/types/domain";

const SAMPLE_PROMPT =
  "40 vegetarian thalis at KES College canteen, available for collection before 4 PM.";

interface FormState {
  food_name: string;
  total_quantity: string;
  unit: string;
  food_type: FoodType;
  allergen_status: AllergenStatus;
  allergens_text: string;
  pickup_address: string;
  collection_deadline: string;
  food_expiry: string;
  notes: string;
}

function defaultFutureInput(hours: number): string {
  return toLocalDateTimeInputValue(new Date(Date.now() + hours * 3600 * 1000));
}

export default function CreateDonationPage() {
  const router = useRouter();
  const { account, integrations, loading: sessionLoading } = useDemoSession();

  const [naturalText, setNaturalText] = useState(SAMPLE_PROMPT);
  const [formOpen, setFormOpen] = useState(true);
  const [aiMessage, setAiMessage] = useState<{
    tone: "info" | "warning";
    text: string;
  } | null>(null);
  const [aiSuggestedFields, setAiSuggestedFields] = useState<Set<string>>(
    new Set()
  );
  const [clarifications, setClarifications] = useState<string[]>([]);

  const [form, setForm] = useState<FormState>({
    food_name: "",
    total_quantity: "",
    unit: "portions",
    food_type: "unknown",
    allergen_status: "unknown",
    allergens_text: "",
    pickup_address: "",
    collection_deadline: defaultFutureInput(3),
    food_expiry: "",
    notes: "",
  });

  const [donorConfirmed, setDonorConfirmed] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 2: Saved listing awaiting location confirmation & publish
  const [savedListing, setSavedListing] = useState<Listing | null>(null);
  const [locAddress, setLocAddress] = useState("");
  const [locResolution, setLocResolution] = useState<{
    geocoded: boolean;
    provider: "google_maps" | "manual_text_only";
    message: string;
    latitude: number | null;
    longitude: number | null;
    area_label: string;
  } | null>(null);
  const [resolvingLoc, setResolvingLoc] = useState(false);
  const [confirmingLoc, setConfirmingLoc] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const handleExtractWithAi = async () => {
    setErrorMsg(null);
    setAiMessage(null);
    setClarifications([]);
    setExtracting(true);
    try {
      const res = await fetch("/api/ai/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: naturalText }),
      });
      const json = await res.json();
      setFormOpen(true);

      if (!json.success) {
        setAiMessage({
          tone: "warning",
          text:
            json.error?.message ||
            "AI extraction is unavailable. Your text is preserved below for manual entry.",
        });
        return;
      }

      const f = json.data.fields;
      const suggested = new Set<string>();
      if (f.food_name) suggested.add("food_name");
      if (f.quantity) suggested.add("total_quantity");
      if (f.unit) suggested.add("unit");
      if (f.food_type !== "unknown") suggested.add("food_type");
      if (f.location_text) suggested.add("pickup_address");
      if (f.collection_deadline_iso) suggested.add("collection_deadline");
      if (f.food_expiry_iso) suggested.add("food_expiry");
      if (f.allergen_status !== "unknown") suggested.add("allergen_status");

      setAiSuggestedFields(suggested);
      setClarifications(f.clarification_questions || []);
      setForm((prev) => ({
        ...prev,
        food_name: f.food_name || prev.food_name,
        total_quantity: f.quantity ? String(f.quantity) : prev.total_quantity,
        unit: f.unit || prev.unit,
        food_type: f.food_type || "unknown",
        allergen_status: f.allergen_status || "unknown",
        allergens_text:
          Array.isArray(f.allergens) && f.allergens.length > 0
            ? f.allergens.join(", ")
            : prev.allergens_text,
        pickup_address: f.location_text || prev.pickup_address,
        collection_deadline: f.collection_deadline_iso
          ? toLocalDateTimeInputValue(new Date(f.collection_deadline_iso))
          : prev.collection_deadline,
        food_expiry: f.food_expiry_iso
          ? toLocalDateTimeInputValue(new Date(f.food_expiry_iso))
          : "",
      }));
      setDonorConfirmed(false);
      setAiMessage({
        tone: "info",
        text: "Draft fields populated by AI. Review, edit any highlighted fields, and confirm before saving.",
      });
    } finally {
      setExtracting(false);
    }
  };

  const applySampleManualTemplate = () => {
    setErrorMsg(null);
    setAiSuggestedFields(new Set());
    setAiMessage({
      tone: "info",
      text: "Sample template loaded manually (non-AI helper). Review and edit all fields before confirming.",
    });
    setForm({
      food_name: "Vegetarian Thalis",
      total_quantity: "40",
      unit: "thalis",
      food_type: "vegetarian",
      allergen_status: "unknown",
      allergens_text: "",
      pickup_address: "KES College Canteen, Ground Floor, Kandivali West",
      collection_deadline: defaultFutureInput(3),
      food_expiry: defaultFutureInput(5),
      notes: naturalText,
    });
    setDonorConfirmed(false);
    setFormOpen(true);
  };

  const handleSaveAndProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const qty = Number(form.total_quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setErrorMsg("Quantity must be a positive whole number.");
      return;
    }
    if (!donorConfirmed) {
      setErrorMsg(
        "Please check the confirmation box to verify these details are accurate."
      );
      return;
    }

    const allergens =
      form.allergen_status === "known"
        ? form.allergens_text
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    setSavingDraft(true);
    try {
      const deadlineIso = new Date(form.collection_deadline).toISOString();
      const expiryIso = form.food_expiry
        ? new Date(form.food_expiry).toISOString()
        : null;

      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          food_name: form.food_name,
          total_quantity: qty,
          unit: form.unit,
          food_type: form.food_type,
          allergen_status: form.allergen_status,
          allergens,
          pickup_address: form.pickup_address,
          collection_deadline: deadlineIso,
          food_expiry: expiryIso,
          notes: form.notes || null,
          donor_confirmed: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Failed to save donation draft.");
        return;
      }

      const created: Listing = json.data.listing;
      setSavedListing(created);
      setLocAddress(created.pickup_address);
      await runLocationResolve(created.pickup_address);
    } finally {
      setSavingDraft(false);
    }
  };

  const runLocationResolve = async (addr: string) => {
    setResolvingLoc(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/location/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: addr }),
      });
      const json = await res.json();
      if (json.success) {
        setLocResolution({
          geocoded: json.data.geocoded,
          provider: json.data.provider,
          message: json.data.message,
          latitude: json.data.candidate.latitude,
          longitude: json.data.candidate.longitude,
          area_label: json.data.candidate.area_label,
        });
      }
    } finally {
      setResolvingLoc(false);
    }
  };

  const handleConfirmLocation = async () => {
    if (!savedListing) return;
    setConfirmingLoc(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${savedListing.id}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup_address: locAddress,
          area_label: locResolution?.area_label,
          latitude: locResolution?.latitude ?? null,
          longitude: locResolution?.longitude ?? null,
          mode: locResolution?.geocoded
            ? "geocoded"
            : "manual_text_confirmed",
          confirmed: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Could not confirm location.");
        return;
      }
      setSavedListing(json.data.listing);
    } finally {
      setConfirmingLoc(false);
    }
  };

  const handlePublish = async () => {
    if (!savedListing) return;
    setPublishing(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${savedListing.id}/publish`, {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.error?.message || "Failed to publish listing.");
        return;
      }
      router.push("/donor");
    } finally {
      setPublishing(false);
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

  const aiOutline = (field: string) =>
    aiSuggestedFields.has(field)
      ? "border-[#1D4ED8] ring-1 ring-[#1D4ED8]/30"
      : "border-[#D6D3D1]";

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-14">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/donor"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Donor Dashboard
        </Link>
        <span className="text-xs font-medium text-[#57534E]">
          Posting as <strong>{account.name}</strong>
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-[#1C1917] sm:text-3xl">
          Create Surplus Food Donation
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Describe your food in plain language or fill the structured form
          manually. Nothing is published until you review details and confirm
          the pickup location.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-[#B91C1C]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!savedListing ? (
        <>
          {/* Natural Language Input */}
          <section className="rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="natural-donation-text"
                className="text-sm font-semibold text-[#1C1917]"
              >
                1. Describe the surplus food
              </label>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  integrations.ai_configured || integrations.openai_configured
                    ? "bg-blue-50 text-[#1D4ED8]"
                    : "bg-stone-100 text-[#57534E]"
                }`}
              >
                {integrations.ai_configured || integrations.openai_configured
                  ? `AI Structured Extraction Ready (${
                      integrations.ai_provider === "xai_grok"
                        ? "xAI Grok"
                        : "OpenAI"
                    })`
                  : "AI Not Configured (Manual Fallback Active)"}
              </span>
            </div>

            <textarea
              id="natural-donation-text"
              rows={3}
              value={naturalText}
              onChange={(e) => setNaturalText(e.target.value)}
              placeholder='e.g. "40 vegetarian thalis at KES College canteen, available for collection before 4 PM."'
              className="w-full rounded-lg border border-[#D6D3D1] bg-[#FAFAF7] p-3 text-[#1C1917] focus:border-[#166534] focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={extracting || naturalText.trim().length < 3}
                onClick={() => void handleExtractWithAi()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {extracting ? "Extracting..." : "Extract Details with AI"}
              </button>

              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D6D3D1] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] hover:bg-stone-50"
              >
                <Edit3 className="h-4 w-4" />
                Enter Manually
              </button>

              <button
                type="button"
                onClick={applySampleManualTemplate}
                className="text-xs font-semibold text-[#166534] hover:underline"
              >
                Fill sample thali form (non-AI helper)
              </button>
            </div>

            {aiMessage && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
                  aiMessage.tone === "warning"
                    ? "border-amber-300 bg-amber-50 text-[#B45309]"
                    : "border-blue-200 bg-blue-50 text-[#1D4ED8]"
                }`}
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{aiMessage.text}</span>
              </div>
            )}

            {clarifications.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-[#B45309]">
                <p className="font-semibold">Please clarify before publishing:</p>
                <ul className="mt-1 list-disc pl-5">
                  {clarifications.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Editable Preview Form */}
          {formOpen && (
            <form
              onSubmit={handleSaveAndProceed}
              className="rounded-xl border border-[#D6D3D1] bg-white p-5 shadow-sm space-y-5"
            >
              <div className="border-b border-stone-100 pb-3">
                <h2 className="text-lg font-bold text-[#1C1917]">
                  2. Editable Preview & Food Safety Details
                </h2>
                <p className="text-xs text-[#57534E]">
                  Feeding Hand never invents expiry times or allergens. Verify
                  each field carefully.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Food Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.food_name}
                    onChange={(e) => {
                      setForm({ ...form, food_name: e.target.value });
                      setDonorConfirmed(false);
                    }}
                    placeholder="e.g. Vegetarian Thalis"
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "food_name"
                    )}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={10000}
                    value={form.total_quantity}
                    onChange={(e) => {
                      setForm({ ...form, total_quantity: e.target.value });
                      setDonorConfirmed(false);
                    }}
                    placeholder="40"
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "total_quantity"
                    )}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Unit *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.unit}
                    onChange={(e) => {
                      setForm({ ...form, unit: e.target.value });
                      setDonorConfirmed(false);
                    }}
                    placeholder="portions, thalis, boxes, kg"
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "unit"
                    )}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Food Category *
                  </label>
                  <select
                    value={form.food_type}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        food_type: e.target.value as FoodType,
                      });
                      setDonorConfirmed(false);
                    }}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "food_type"
                    )}`}
                  >
                    <option value="vegetarian">Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="non_vegetarian">Non-Vegetarian</option>
                    <option value="unknown">Unknown / Unspecified</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Allergen Information *
                  </label>
                  <select
                    value={form.allergen_status}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        allergen_status: e.target.value as AllergenStatus,
                      });
                      setDonorConfirmed(false);
                    }}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "allergen_status"
                    )}`}
                  >
                    <option value="unknown">
                      Unknown (Allergens not confirmed)
                    </option>
                    <option value="known">Known allergens present</option>
                    <option value="confirmed_none">
                      Confirmed: No common allergens
                    </option>
                  </select>
                </div>

                {form.allergen_status === "known" && (
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                      List Allergens (comma-separated) *
                    </label>
                    <input
                      required
                      type="text"
                      value={form.allergens_text}
                      onChange={(e) => {
                        setForm({ ...form, allergens_text: e.target.value });
                        setDonorConfirmed(false);
                      }}
                      placeholder="e.g. dairy, peanuts, gluten"
                      className="w-full rounded-lg border border-[#D6D3D1] bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Pickup Address / Location Description *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.pickup_address}
                    onChange={(e) => {
                      setForm({ ...form, pickup_address: e.target.value });
                      setDonorConfirmed(false);
                    }}
                    placeholder="e.g. KES College Canteen, Ground Floor Counter"
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "pickup_address"
                    )}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Collection Deadline *
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={form.collection_deadline}
                    onChange={(e) => {
                      setForm({ ...form, collection_deadline: e.target.value });
                      setDonorConfirmed(false);
                    }}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "collection_deadline"
                    )}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Food Expiry (optional, if known)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.food_expiry}
                    onChange={(e) => {
                      setForm({ ...form, food_expiry: e.target.value });
                      setDonorConfirmed(false);
                    }}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none ${aiOutline(
                      "food_expiry"
                    )}`}
                  />
                  <p className="mt-1 text-xs text-[#57534E]">
                    Leave blank if not supplied — never guessed.
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-[#1C1917]">
                    Pickup Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Packaging details or gate instructions"
                    className="w-full rounded-lg border border-[#D6D3D1] bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
                  />
                </div>
              </div>

              {/* Explicit Donor Confirmation */}
              <div className="rounded-xl border border-stone-200 bg-[#FAFAF7] p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={donorConfirmed}
                    onChange={(e) => setDonorConfirmed(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[#D6D3D1] text-[#166534] focus:ring-[#166534]"
                  />
                  <span className="text-sm text-[#1C1917]">
                    <strong>Explicit Donor Confirmation:</strong> I have
                    reviewed the food name, quantity, category, allergens, and
                    deadlines above and confirm they are accurate.
                  </span>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingDraft || !donorConfirmed}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingDraft
                    ? "Saving Draft..."
                    : "Save & Confirm Location →"}
                </button>
              </div>
            </form>
          )}
        </>
      ) : (
        /* Step 3: Location Confirmation & Publish */
        <section className="rounded-xl border border-[#D6D3D1] bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-[#B45309]">
                Step 3 of 3 — Required Before Publishing
              </span>
              <h2 className="mt-1 text-xl font-bold text-[#1C1917]">
                Confirm Pickup Location
              </h2>
            </div>
            {savedListing.location_confirmed_at && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Location Confirmed
              </span>
            )}
          </div>

          <div className="space-y-3">
            <label
              htmlFor="confirm-loc-address"
              className="block text-sm font-medium text-[#1C1917]"
            >
              Pickup Address / Instructions
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="confirm-loc-address"
                type="text"
                value={locAddress}
                onChange={(e) => setLocAddress(e.target.value)}
                className="min-w-[240px] flex-1 rounded-lg border border-[#D6D3D1] bg-white px-3 py-2.5 text-[#1C1917] focus:border-[#166534] focus:outline-none"
              />
              <button
                type="button"
                disabled={resolvingLoc || locAddress.trim().length < 3}
                onClick={() => void runLocationResolve(locAddress)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D6D3D1] px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-stone-50"
              >
                {resolvingLoc ? "Checking..." : "Check Address"}
              </button>
            </div>
          </div>

          {/* Honest Location Preview */}
          <div className="rounded-xl border border-stone-200 bg-[#FAFAF7] p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <MapPin className="h-4 w-4 text-[#166534]" />
              <span>
                {locResolution?.geocoded
                  ? "Geocoded Location Preview (Google Maps)"
                  : "Location Text Preview (No Geocoding — Google Maps Not Configured)"}
              </span>
            </div>
            <p className="text-sm text-[#1C1917] font-medium">{locAddress}</p>
            {locResolution && (
              <p className="text-xs text-[#57534E]">{locResolution.message}</p>
            )}
            {locResolution?.latitude != null &&
              locResolution?.longitude != null && (
                <p className="text-xs font-mono text-[#166534]">
                  Coordinates: {locResolution.latitude.toFixed(5)},{" "}
                  {locResolution.longitude.toFixed(5)}
                </p>
              )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={confirmingLoc || locAddress.trim().length < 3}
              onClick={() => void handleConfirmLocation()}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                savedListing.location_confirmed_at
                  ? "border border-emerald-300 bg-emerald-50 text-[#166534]"
                  : "bg-[#B45309] text-white hover:bg-amber-800"
              }`}
            >
              <MapPin className="h-4 w-4" />
              {confirmingLoc
                ? "Confirming..."
                : savedListing.location_confirmed_at
                ? "Location Confirmed (Click to Update)"
                : "Confirm This Pickup Location"}
            </button>

            <button
              type="button"
              disabled={!savedListing.location_confirmed_at || publishing}
              onClick={() => void handlePublish()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {publishing ? "Publishing..." : "Publish Donation"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
