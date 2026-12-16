import { fail, ok } from "@/lib/errors";
import { checkRateLimit } from "@/lib/security";
import {
  getDonorDashboardStats,
  getPlatformImpactStats,
} from "@/services/analytics";
import { getDemoSession } from "@/services/session";

export async function GET() {
  try {
    const session = await getDemoSession();
    checkRateLimit(`dashboard:${session?.id || "anon"}`, 30);
    const platform = await getPlatformImpactStats(session);
    const donor =
      session?.role === "donor"
        ? await getDonorDashboardStats(session)
        : null;

    return ok({
      platform,
      donor,
      account: session,
    });
  } catch (err) {
    return fail(err);
  }
}
