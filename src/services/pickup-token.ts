import crypto from "node:crypto";
import { getIntegrationConfigStatus } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { expireDueRecords, mutateStore } from "@/lib/store";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Claim, DemoAccount, Listing, PickupToken } from "@/types/domain";

const DEFAULT_TTL_MINUTES = Number(process.env.PICKUP_TOKEN_TTL_MINUTES || 30);

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export interface IssuedQrResult {
  claim_id: string;
  qr_payload: string;
  expires_at: string;
  is_demo_credential: boolean;
  note: string;
}

export async function issuePickupToken(
  claimer: DemoAccount,
  claimId: string
): Promise<IssuedQrResult> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const requestedExpIso = new Date(
    Date.now() + DEFAULT_TTL_MINUTES * 60 * 1000
  ).toISOString();

  if (!claimer.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("issue_pickup_token", {
      p_claim: claimId,
      p_token_hash: tokenHash,
      p_expires_at: requestedExpIso,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not issue pickup credential.");
    }
    return {
      claim_id: claimId,
      qr_payload: `fh1.${claimId}.${rawToken}`,
      expires_at: String(data.expires_at),
      is_demo_credential: false,
      note: "Single-use SHA-256 pickup credential stored in Supabase PostgreSQL.",
    };
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) {
      throw new AppError("NOT_FOUND", 404, "Claim not found.");
    }
    if (claim.claimer_id !== claimer.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "You can only generate pickup codes for your own claims."
      );
    }
    if (claim.status !== "reserved") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Pickup code cannot be issued because claim status is '${claim.status}'.`
      );
    }

    const listing = state.listings.find((l) => l.id === claim.listing_id);
    if (!listing || (listing.status !== "active" && listing.status !== "full")) {
      throw new AppError(
        "INVALID_STATE",
        409,
        "The underlying donation listing is no longer active."
      );
    }

    const nowMs = Date.now();
    const deadlineMs = Date.parse(listing.collection_deadline);
    if (deadlineMs <= nowMs) {
      throw new AppError(
        "INVALID_STATE",
        409,
        "The collection deadline has passed."
      );
    }

    const nowIso = new Date(nowMs).toISOString();
    for (const existing of state.pickup_tokens) {
      if (
        existing.claim_id === claim.id &&
        !existing.used_at &&
        !existing.revoked_at
      ) {
        existing.revoked_at = nowIso;
      }
    }

    const ttlMs = DEFAULT_TTL_MINUTES * 60 * 1000;
    const expiresAtMs = Math.min(nowMs + ttlMs, deadlineMs);
    const expiresAtIso = new Date(expiresAtMs).toISOString();

    const tokenRecord: PickupToken = {
      id: `tok-${crypto.randomUUID().slice(0, 8)}`,
      claim_id: claim.id,
      token_hash: tokenHash,
      expires_at: expiresAtIso,
      used_at: null,
      revoked_at: null,
      created_at: nowIso,
    };
    state.pickup_tokens.push(tokenRecord);

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: claimer.id,
      action: "pickup_token.issued",
      entity_type: "pickup_token",
      entity_id: tokenRecord.id,
      metadata: { claim_id: claim.id, expires_at: expiresAtIso },
      created_at: nowIso,
    });

    return {
      claim_id: claim.id,
      qr_payload: `fh1.${claim.id}.${rawToken}`,
      expires_at: expiresAtIso,
      is_demo_credential: true,
      note: "Demo Mode pickup credential (generated with Node crypto + SHA-256 hash storage on server; simulated demo accounts).",
    };
  });
}

export interface VerifyPickupResult {
  claim: Claim;
  listing: Pick<Listing, "id" | "food_name" | "unit">;
  message: string;
}

export async function verifyPickupCode(
  donor: DemoAccount,
  rawCode: string
): Promise<VerifyPickupResult> {
  const trimmed = rawCode.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3 || parts[0] !== "fh1" || !parts[1] || !parts[2]) {
    throw new AppError(
      "TOKEN_INVALID",
      422,
      "Invalid pickup code format. Expected a code starting with 'fh1.'."
    );
  }
  const [, claimId, rawToken] = parts;
  const incomingHash = hashToken(rawToken);

  if (!donor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("verify_pickup", {
      p_claim: claimId,
      p_token_hash: incomingHash,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not verify pickup code.");
    }

    const { data: listingRow } = await supabase
      .from("listings")
      .select("id, food_name, unit")
      .eq("id", data.listing_id)
      .single();

    return {
      claim: {
        id: String(data.id),
        listing_id: String(data.listing_id),
        claimer_id: String(data.claimer_id),
        claimer_name: "Verified Claimer",
        claimer_organisation: "",
        quantity: Number(data.quantity),
        status: String(data.status) as Claim["status"],
        handover_confirmed_at: data.handover_confirmed_at ?? null,
        receipt_confirmed_at: data.receipt_confirmed_at ?? null,
        created_at: String(data.created_at),
        updated_at: String(data.updated_at),
      },
      listing: {
        id: String(listingRow?.id ?? data.listing_id),
        food_name: String(listingRow?.food_name ?? "Surplus Food"),
        unit: String(listingRow?.unit ?? "portions"),
      },
      message:
        "Code verified and single-use token consumed. Check the claimer details, hand over the food, and click Confirm Handover.",
    };
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) {
      throw new AppError(
        "TOKEN_INVALID",
        422,
        "Pickup code does not match any active claim."
      );
    }

    const listing = state.listings.find((l) => l.id === claim.listing_id);
    if (!listing) {
      throw new AppError(
        "TOKEN_INVALID",
        422,
        "Associated donation listing no longer exists."
      );
    }

    if (listing.donor_id !== donor.id) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "This pickup code belongs to a different donor's listing."
      );
    }

    const tokenRecord = state.pickup_tokens.find(
      (t) => t.claim_id === claim.id && t.token_hash === incomingHash
    );

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (!tokenRecord) {
      state.audit_logs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        actor_id: donor.id,
        action: "pickup_token.verify_failed",
        entity_type: "claim",
        entity_id: claim.id,
        metadata: { reason: "hash_mismatch" },
        created_at: nowIso,
      });
      throw new AppError(
        "TOKEN_INVALID",
        422,
        "Invalid pickup credential. Please ask the claimer to display a fresh code."
      );
    }

    if (tokenRecord.used_at) {
      state.audit_logs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        actor_id: donor.id,
        action: "pickup_token.reuse_rejected",
        entity_type: "pickup_token",
        entity_id: tokenRecord.id,
        metadata: { claim_id: claim.id },
        created_at: nowIso,
      });
      throw new AppError(
        "TOKEN_USED",
        409,
        "This pickup code has already been used and cannot be reused."
      );
    }

    if (tokenRecord.revoked_at) {
      throw new AppError(
        "TOKEN_INVALID",
        422,
        "This pickup code was revoked because a newer code was generated."
      );
    }

    if (Date.parse(tokenRecord.expires_at) <= nowMs) {
      throw new AppError(
        "TOKEN_EXPIRED",
        422,
        "This pickup code has expired. Ask the claimer to generate a new code."
      );
    }

    if (claim.status !== "reserved") {
      throw new AppError(
        "TOKEN_USED",
        409,
        `Claim is already in '${claim.status}' state and cannot be verified again.`
      );
    }

    if (listing.status !== "active" && listing.status !== "full") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Donation listing is '${listing.status}' and cannot be fulfilled.`
      );
    }

    tokenRecord.used_at = nowIso;
    claim.status = "pickup_pending";
    claim.updated_at = nowIso;

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: donor.id,
      action: "pickup_token.verified",
      entity_type: "claim",
      entity_id: claim.id,
      metadata: { quantity: claim.quantity, claimer_name: claim.claimer_name },
      created_at: nowIso,
    });

    return {
      claim,
      listing: {
        id: listing.id,
        food_name: listing.food_name,
        unit: listing.unit,
      },
      message:
        "Code verified and single-use token consumed. Check the claimer details, hand over the food, and click Confirm Handover.",
    };
  });
}

export async function confirmClaimParticipant(
  actor: DemoAccount,
  claimId: string
): Promise<Claim> {
  if (!actor.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("confirm_claim", {
      p_claim: claimId,
    });
    if (error || !data) {
      mapSupabaseError(error, "Could not confirm pickup.");
    }
    return {
      id: String(data.id),
      listing_id: String(data.listing_id),
      claimer_id: String(data.claimer_id),
      claimer_name: actor.role === "claimer" ? actor.name : "Claimer",
      claimer_organisation: "",
      quantity: Number(data.quantity),
      status: String(data.status) as Claim["status"],
      handover_confirmed_at: data.handover_confirmed_at ?? null,
      receipt_confirmed_at: data.receipt_confirmed_at ?? null,
      created_at: String(data.created_at),
      updated_at: String(data.updated_at),
    };
  }

  return mutateStore((state) => {
    expireDueRecords(state);
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) {
      throw new AppError("NOT_FOUND", 404, "Claim not found.");
    }
    const listing = state.listings.find((l) => l.id === claim.listing_id);
    if (!listing) {
      throw new AppError("NOT_FOUND", 404, "Listing not found.");
    }

    const isClaimer = claim.claimer_id === actor.id;
    const isDonor = listing.donor_id === actor.id;
    if (!isClaimer && !isDonor) {
      throw new AppError(
        "FORBIDDEN",
        403,
        "Only the claimer or listing donor can confirm this pickup."
      );
    }

    if (claim.status === "collected") {
      return claim;
    }

    if (claim.status !== "pickup_pending") {
      throw new AppError(
        "INVALID_STATE",
        409,
        "Pickup code must be verified by the donor before confirming handover or receipt."
      );
    }

    const nowIso = new Date().toISOString();
    if (isDonor && !claim.handover_confirmed_at) {
      claim.handover_confirmed_at = nowIso;
      state.audit_logs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        actor_id: actor.id,
        action: "claim.handover_confirmed",
        entity_type: "claim",
        entity_id: claim.id,
        metadata: {},
        created_at: nowIso,
      });
    }

    if (isClaimer && !claim.receipt_confirmed_at) {
      claim.receipt_confirmed_at = nowIso;
      state.audit_logs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        actor_id: actor.id,
        action: "claim.receipt_confirmed",
        entity_type: "claim",
        entity_id: claim.id,
        metadata: {},
        created_at: nowIso,
      });
    }

    if (claim.handover_confirmed_at && claim.receipt_confirmed_at) {
      claim.status = "collected";
      state.audit_logs.unshift({
        id: `aud-${crypto.randomUUID().slice(0, 8)}`,
        actor_id: actor.id,
        action: "claim.collected",
        entity_type: "claim",
        entity_id: claim.id,
        metadata: { quantity: claim.quantity },
        created_at: nowIso,
      });
    }

    claim.updated_at = nowIso;
    return claim;
  });
}
