import { fail, ok } from "@/lib/errors";
import {
  getDonorDashboardStats,
  getPlatformImpactStats,
} from "@/services/analytics";
import { getDemoSession } from "@/services/session";

export async function GET() {
  try {
    const session = await getDemoSession();
    const platform = getPlatformImpactStats();
    const donor =
      session?.role === "donor" ? getDonorDashboardStats(session) : null;

    return ok({
      platform,
      donor,
      account: session,
    });
  } catch (err) {
    return fail(err);
  }
}
