import { cookies } from "next/headers";
import { getIntegrationConfigStatus } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { DEMO_ACCOUNTS, findDemoAccount, getStore } from "@/lib/store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DemoAccount, Role } from "@/types/domain";

export const DEMO_SESSION_COOKIE = "fh_demo_account_id";

export async function getDemoSession(): Promise<DemoAccount | null> {
  // 1. Check real Supabase Auth session if configured
  const cfg = getIntegrationConfigStatus();
  if (cfg.supabase_configured) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("id, name, role, verification_status")
          .eq("id", user.id)
          .single();

        if (profile) {
          let orgName = "";
          let phone = "";
          if (profile.role === "donor") {
            const { data: dp } = await supabase
              .from("donor_profiles")
              .select("organisation_name, contact_phone")
              .eq("user_id", user.id)
              .single();
            orgName = dp?.organisation_name ?? "";
            phone = dp?.contact_phone ?? "";
          } else if (profile.role === "claimer") {
            const { data: cp } = await supabase
              .from("claimer_profiles")
              .select("organisation_name, contact_phone")
              .eq("user_id", user.id)
              .single();
            orgName = cp?.organisation_name ?? "";
            phone = cp?.contact_phone ?? "";
          }

          return {
            id: profile.id,
            name: profile.name,
            role: profile.role as Role,
            organisation_name: orgName,
            contact_phone: phone,
            verification_status:
              profile.verification_status as DemoAccount["verification_status"],
            is_demo: false,
            badge_label:
              profile.verification_status === "organisation_reviewed"
                ? "Organisation Reviewed"
                : profile.verification_status === "contact_verified"
                ? "Email Verified"
                : "Unverified Account",
          };
        }
      }
    } catch {
      // Fall back to Demo Mode cookie if Supabase schema/session isn't active yet
    }
  }

  // 2. Demo Mode session fallback (never allows admin)
  const cookieStore = await cookies();
  const accountId = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  const base = findDemoAccount(accountId);
  if (!base) return null;

  const override = getStore().profile_overrides?.[base.id];
  if (!override) return base;

  return {
    ...base,
    name: override.name ?? base.name,
    organisation_name: override.organisation_name ?? base.organisation_name,
    contact_phone: override.contact_phone ?? base.contact_phone,
    verification_status:
      override.verification_status ?? base.verification_status,
  };
}

export async function requireDemoSession(
  requiredRole?: Role
): Promise<DemoAccount> {
  const account = await getDemoSession();
  if (!account) {
    throw new AppError(
      "UNAUTHENTICATED",
      401,
      "Please sign in or choose a Demo Donor / Demo Claimer account first."
    );
  }
  if (requiredRole && account.role !== requiredRole) {
    throw new AppError(
      "FORBIDDEN",
      403,
      `This action requires ${requiredRole} access. You are currently signed in as ${account.role}.`
    );
  }
  return account;
}

export function listDemoAccounts(): DemoAccount[] {
  return DEMO_ACCOUNTS;
}
