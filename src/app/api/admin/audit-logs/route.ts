import { fail, ok } from "@/lib/errors";
import { checkRateLimit } from "@/lib/security";
import { listAuditLogs } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function GET(req: Request) {
  try {
    const admin = await requireDemoSession("admin");
    checkRateLimit(`admin:audit:${admin.id}`, 30);
    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get("limit") || 50);
    const audit_logs = await listAuditLogs(
      admin,
      Number.isFinite(limit) ? limit : 50
    );
    return ok({ audit_logs });
  } catch (err) {
    return fail(err);
  }
}
