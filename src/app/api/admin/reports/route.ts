import { fail, ok } from "@/lib/errors";
import { checkRateLimit } from "@/lib/security";
import { listReports } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const admin = await requireDemoSession("admin");
    checkRateLimit(`admin:reports:${admin.id}`, 30);
    return ok({ reports: listReports(admin) });
  } catch (err) {
    return fail(err);
  }
}
