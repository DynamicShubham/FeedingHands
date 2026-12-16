import crypto from "node:crypto";
import { getIntegrationConfigStatus } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { getStore, mutateStore } from "@/lib/store";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AuditEvent,
  DemoAccount,
  ReportRecord,
  VerificationRequest,
} from "@/types/domain";

export async function updateOwnProfile(
  user: DemoAccount,
  input: { name: string; organisation_name: string; contact_phone: string }
): Promise<DemoAccount> {
  if (!user.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { error: pErr } = await supabase
      .from("profiles")
      .update({ name: input.name, updated_at: new Date().toISOString() })
      .eq("id", user.id);
    if (pErr) mapSupabaseError(pErr, "Could not update profile.");

    if (user.role === "donor") {
      await supabase
        .from("donor_profiles")
        .upsert(
          {
            user_id: user.id,
            organisation_name: input.organisation_name,
            contact_phone: input.contact_phone,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
    } else if (user.role === "claimer") {
      await supabase
        .from("claimer_profiles")
        .upsert(
          {
            user_id: user.id,
            organisation_name: input.organisation_name,
            contact_phone: input.contact_phone,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
    }

    return {
      ...user,
      name: input.name,
      organisation_name: input.organisation_name,
      contact_phone: input.contact_phone,
    };
  }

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

export async function submitVerification(
  user: DemoAccount,
  input: { verification_type: string; details: Record<string, unknown> }
): Promise<VerificationRequest> {
  if (user.role !== "donor" && user.role !== "claimer") {
    throw new AppError(
      "FORBIDDEN",
      403,
      "Only donors and claimers can request verification."
    );
  }

  if (!user.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data: existing } = await supabase
      .from("verifications")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "pending");

    if (existing && existing.length > 0) {
      throw new AppError(
        "INVALID_STATE",
        409,
        "You already have a pending verification request under review."
      );
    }

    const { data, error } = await supabase
      .from("verifications")
      .insert({
        user_id: user.id,
        verification_type: input.verification_type,
        details: input.details,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !data) {
      mapSupabaseError(error, "Could not submit verification request.");
    }

    return {
      id: String(data.id),
      user_id: user.id,
      user_name: user.name,
      user_role: user.role,
      verification_type: String(data.verification_type),
      details: (data.details as Record<string, unknown>) || {},
      status: String(data.status) as VerificationRequest["status"],
      note: data.note ?? null,
      reviewed_by: data.reviewed_by ?? null,
      reviewed_at: data.reviewed_at ?? null,
      created_at: String(data.created_at),
      updated_at: String(data.updated_at),
    };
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

export async function listMyVerifications(
  user: DemoAccount
): Promise<VerificationRequest[]> {
  if (!user.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("verifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) mapSupabaseError(error);
    return (data || []).map((r) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      user_name: user.name,
      user_role: user.role === "donor" ? "donor" : "claimer",
      verification_type: String(r.verification_type),
      details: (r.details as Record<string, unknown>) || {},
      status: String(r.status) as VerificationRequest["status"],
      note: r.note ?? null,
      reviewed_by: r.reviewed_by ?? null,
      reviewed_at: r.reviewed_at ?? null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  return getStore().verifications.filter((v) => v.user_id === user.id);
}

export async function listAllVerifications(
  admin: DemoAccount
): Promise<VerificationRequest[]> {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }
  if (!admin.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("verifications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) mapSupabaseError(error);
    return (data || []).map((r) => ({
      id: String(r.id),
      user_id: String(r.user_id),
      user_name: String(r.user_id).slice(0, 8),
      user_role: "donor",
      verification_type: String(r.verification_type),
      details: (r.details as Record<string, unknown>) || {},
      status: String(r.status) as VerificationRequest["status"],
      note: r.note ?? null,
      reviewed_by: r.reviewed_by ?? null,
      reviewed_at: r.reviewed_at ?? null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  return getStore().verifications;
}

export async function reviewVerification(
  admin: DemoAccount,
  verificationId: string,
  decision: { status: "approved" | "rejected"; note?: string }
): Promise<VerificationRequest> {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }

  if (!admin.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("verifications")
      .update({
        status: decision.status,
        note: decision.note ?? null,
        reviewed_by: admin.id,
        reviewed_at: now,
        updated_at: now,
      })
      .eq("id", verificationId)
      .eq("status", "pending")
      .select("*")
      .single();
    if (error || !data) mapSupabaseError(error, "Verification not found or already decided.");
    return {
      id: String(data.id),
      user_id: String(data.user_id),
      user_name: String(data.user_id).slice(0, 8),
      user_role: "donor",
      verification_type: String(data.verification_type),
      details: (data.details as Record<string, unknown>) || {},
      status: String(data.status) as VerificationRequest["status"],
      note: data.note ?? null,
      reviewed_by: data.reviewed_by ?? null,
      reviewed_at: data.reviewed_at ?? null,
      created_at: String(data.created_at),
      updated_at: String(data.updated_at),
    };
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

export async function createReport(
  user: DemoAccount,
  input: {
    listing_id?: string | null;
    claim_id?: string | null;
    reason: string;
  }
): Promise<ReportRecord> {
  if (!user.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: user.id,
        listing_id: input.listing_id ?? null,
        claim_id: input.claim_id ?? null,
        reason: input.reason,
        status: "open",
      })
      .select("*")
      .single();
    if (error || !data) mapSupabaseError(error, "Could not file report.");
    return {
      id: String(data.id),
      reporter_id: user.id,
      reporter_name: user.name,
      listing_id: data.listing_id ?? null,
      claim_id: data.claim_id ?? null,
      reason: String(data.reason),
      status: String(data.status) as ReportRecord["status"],
      resolution_note: data.resolution_note ?? null,
      resolved_by: data.resolved_by ?? null,
      resolved_at: data.resolved_at ?? null,
      created_at: String(data.created_at),
      updated_at: String(data.updated_at),
    };
  }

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

export async function listReports(admin: DemoAccount): Promise<ReportRecord[]> {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }
  if (!admin.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) mapSupabaseError(error);
    return (data || []).map((r) => ({
      id: String(r.id),
      reporter_id: String(r.reporter_id),
      reporter_name: String(r.reporter_id).slice(0, 8),
      listing_id: r.listing_id ?? null,
      claim_id: r.claim_id ?? null,
      reason: String(r.reason),
      status: String(r.status) as ReportRecord["status"],
      resolution_note: r.resolution_note ?? null,
      resolved_by: r.resolved_by ?? null,
      resolved_at: r.resolved_at ?? null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }
  return getStore().reports;
}

export async function resolveReport(
  admin: DemoAccount,
  reportId: string,
  decision: { status: "resolved" | "dismissed"; resolution_note?: string }
): Promise<ReportRecord> {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }
  if (!admin.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("reports")
      .update({
        status: decision.status,
        resolution_note: decision.resolution_note ?? null,
        resolved_by: admin.id,
        resolved_at: now,
        updated_at: now,
      })
      .eq("id", reportId)
      .eq("status", "open")
      .select("*")
      .single();
    if (error || !data) mapSupabaseError(error, "Report not found or already closed.");
    return {
      id: String(data.id),
      reporter_id: String(data.reporter_id),
      reporter_name: String(data.reporter_id).slice(0, 8),
      listing_id: data.listing_id ?? null,
      claim_id: data.claim_id ?? null,
      reason: String(data.reason),
      status: String(data.status) as ReportRecord["status"],
      resolution_note: data.resolution_note ?? null,
      resolved_by: data.resolved_by ?? null,
      resolved_at: data.resolved_at ?? null,
      created_at: String(data.created_at),
      updated_at: String(data.updated_at),
    };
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

export async function listAuditLogs(
  admin: DemoAccount,
  limit = 50
): Promise<AuditEvent[]> {
  if (admin.role !== "admin") {
    throw new AppError("FORBIDDEN", 403, "Admin access required.");
  }
  if (!admin.is_demo && getIntegrationConfigStatus().supabase_configured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(Math.min(limit, 100));
    if (error) mapSupabaseError(error);
    return (data || []).map((e) => ({
      id: String(e.id),
      actor_id: String(e.actor_id ?? "system"),
      action: String(e.action),
      entity_type: String(e.entity_type) as AuditEvent["entity_type"],
      entity_id: String(e.entity_id),
      metadata: (e.metadata as Record<string, unknown>) || {},
      created_at: String(e.created_at),
    }));
  }
  return getStore().audit_logs.slice(0, Math.min(limit, 100));
}
