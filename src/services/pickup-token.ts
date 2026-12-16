import crypto from "node:crypto";
import { AppError } from "@/lib/errors";
import { expireDueRecords, mutateStore } from "@/lib/store";
import type { Claim, DemoAccount, Listing, PickupToken } from "@/types/domain";

const DEFAULT_TTL_MINUTES = Number(process.env.PICKUP_TOKEN_TTL_MINUTES || 30);

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export interface IssuedQrResult {
  claim_id: string;
  qr_payload: string;
  expires_at: string;
  is_demo_credential: true;
  note: string;
}

export function issuePickupToken(
  claimer: DemoAccount,
  claimId: string
): IssuedQrResult {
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
    // Revoke any prior live token for this claim
    for (const existing of state.pickup_tokens) {
      if (
        existing.claim_id === claim.id &&
        !existing.used_at &&
        !existing.revoked_at
      ) {
        existing.revoked_at = nowIso;
      }
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashToken(rawToken);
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
  listing: Listing;
  message: string;
}

export function verifyPickupCode(
  donor: DemoAccount,
  rawCode: string
): VerifyPickupResult {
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

    // Consume token atomically and move to pickup_pending (handover still required)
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
      listing,
      message:
        "Code verified and single-use token consumed. Check the claimer details, hand over the food, and click Confirm Handover.",
    };
  });
}

export function confirmClaimParticipant(
  actor: DemoAccount,
  claimId: string
): Claim {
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
