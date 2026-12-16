import { cookies } from "next/headers";
import { AppError } from "@/lib/errors";
import { DEMO_ACCOUNTS, findDemoAccount } from "@/lib/store";
import type { DemoAccount } from "@/types/domain";

export const DEMO_SESSION_COOKIE = "fh_demo_account_id";

export async function getDemoSession(): Promise<DemoAccount | null> {
  const cookieStore = await cookies();
  const accountId = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  return findDemoAccount(accountId);
}

export async function requireDemoSession(
  requiredRole?: "donor" | "claimer"
): Promise<DemoAccount> {
  const account = await getDemoSession();
  if (!account) {
    throw new AppError(
      "UNAUTHENTICATED",
      401,
      "Please choose a Demo Donor or Demo Claimer account first."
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
