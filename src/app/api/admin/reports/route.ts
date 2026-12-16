import { fail, ok } from "@/lib/errors";
import { checkRateLimit } from "@/lib/security";
import { listReports } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const admin = await requireDemoSession("admin");
    checkRateLimit(`admin:reports:${admin.id}`, 30);
    const reports = await listReports(admin);
    return ok({ reports });
  } catch (err) {
    return fail(err);
  }
}
