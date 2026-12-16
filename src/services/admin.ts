import crypto from "node:crypto";
import { AppError } from "@/lib/errors";
import { getStore, mutateStore } from "@/lib/store";
import type {
  AuditEvent,
  DemoAccount,
  ReportRecord,
  VerificationRequest,
} from "@/types/domain";

export function updateOwnProfile(
  user: DemoAccount,
  input: { name: string; organisation_name: string; contact_phone: string }
): DemoAccount {
  return mutateStore((state) => {
    const now = new Date().toISOString();
    state.profile_overrides[user.id] = {
      ...state.profile_overrides[user.id],
      name: input.name,
      organisation_name: input.organisation_name,
      contact_phone: input.contact_phone,
    };

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: user.id,
      action: "profile.updated",
      entity_type: "profile",
      entity_id: user.id,
      metadata: { name: input.name },
      created_at: now,
    });

    return {
      ...user,
      name: input.name,
      organisation_name: input.organisation_name,
      contact_phone: input.contact_phone,
    };
  });
}

export function submitVerification(
  user: DemoAccount,
  input: { verification_type: string; details: Record<string, unknown> }
): VerificationRequest {
  if (user.role !== "donor" && user.role !== "claimer") {
    throw new AppError(
      "FORBIDDEN",
      403,
      "Only donors and claimers can request verification."
    );
  }

  return mutateStore((state) => {
    const existingPending = state.verifications.find(
      (v) => v.user_id === user.id && v.status === "pending"
    );
    if (existingPending) {
      throw new AppError(
        "INVALID_STATE",
        409,
        "You already have a pending verification request under review."
      );
    }

    const now = new Date().toISOString();
    const record: VerificationRequest = {
      id: `ver-${crypto.randomUUID().slice(0, 8)}`,
      user_id: user.id,
      user_name: user.name,
      user_role: user.role as "donor" | "claimer",
      verification_type: input.verification_type,
      details: input.details,
      status: "pending",
      note: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: now,
      updated_at: now,
    };

    state.verifications.unshift(record);
    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: user.id,
      action: "verification.requested",
      entity_type: "verification",
      entity_id: record.id,
      metadata: { verification_type: input.verification_type },
      created_at: now,
    });

    return record;
  });
}

export function listMyVerifications(userId: string): VerificationRequest[] {
  return getStore().verifications.filter((v) => v.user_id === userId);
}

export function listAllVerifications(): VerificationRequest[] {
  return getStore().verifications;
}

export function reviewVerification(
  admin: DemoAccount,
  verificationId: string,
  decision: { status: "approved" | "rejected"; note?: string }
): VerificationRequest {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }

  return mutateStore((state) => {
    const item = state.verifications.find((v) => v.id === verificationId);
    if (!item) {
      throw new AppError("NOT_FOUND", 404, "Verification request not found.");
    }
    if (item.status !== "pending") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Verification decision is already final (${item.status}).`
      );
    }

    const now = new Date().toISOString();
    item.status = decision.status;
    item.note = decision.note ?? null;
    item.reviewed_by = admin.id;
    item.reviewed_at = now;
    item.updated_at = now;

    if (decision.status === "approved") {
      state.profile_overrides[item.user_id] = {
        ...state.profile_overrides[item.user_id],
        verification_status: "organisation_reviewed",
      };
    }

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: admin.id,
      action: `verification.${decision.status}`,
      entity_type: "verification",
      entity_id: item.id,
      metadata: { target_user_id: item.user_id, note: decision.note ?? null },
      created_at: now,
    });

    return item;
  });
}

export function createReport(
  user: DemoAccount,
  input: {
    listing_id?: string | null;
    claim_id?: string | null;
    reason: string;
  }
): ReportRecord {
  return mutateStore((state) => {
    const now = new Date().toISOString();
    const record: ReportRecord = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      reporter_id: user.id,
      reporter_name: user.name,
      listing_id: input.listing_id ?? null,
      claim_id: input.claim_id ?? null,
      reason: input.reason,
      status: "open",
      resolution_note: null,
      resolved_by: null,
      resolved_at: null,
      created_at: now,
      updated_at: now,
    };

    state.reports.unshift(record);
    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: user.id,
      action: "report.created",
      entity_type: "report",
      entity_id: record.id,
      metadata: {
        listing_id: record.listing_id,
        claim_id: record.claim_id,
      },
      created_at: now,
    });

    return record;
  });
}

export function listReports(admin: DemoAccount): ReportRecord[] {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }
  return getStore().reports;
}

export function resolveReport(
  admin: DemoAccount,
  reportId: string,
  decision: { status: "resolved" | "dismissed"; resolution_note?: string }
): ReportRecord {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }

  return mutateStore((state) => {
    const rep = state.reports.find((r) => r.id === reportId);
    if (!rep) {
      throw new AppError("NOT_FOUND", 404, "Report not found.");
    }
    if (rep.status !== "open") {
      throw new AppError(
        "INVALID_STATE",
        409,
        `Report is already ${rep.status}.`
      );
    }

    const now = new Date().toISOString();
    rep.status = decision.status;
    rep.resolution_note = decision.resolution_note ?? null;
    rep.resolved_by = admin.id;
    rep.resolved_at = now;
    rep.updated_at = now;

    state.audit_logs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      actor_id: admin.id,
      action: `report.${decision.status}`,
      entity_type: "report",
      entity_id: rep.id,
      metadata: {},
      created_at: now,
    });

    return rep;
  });
}

export function listAuditLogs(admin: DemoAccount, limit = 50): AuditEvent[] {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }
  return getStore().audit_logs.slice(0, Math.min(limit, 100));
}
