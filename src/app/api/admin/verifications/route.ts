import { fail, ok } from "@/lib/errors";
import { checkRateLimit } from "@/lib/security";
import { listAllVerifications } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const admin = await requireDemoSession("admin");
    checkRateLimit(`admin:verifications:${admin.id}`, 30);
    const verifications = await listAllVerifications(admin);
    return ok({ verifications });
  } catch (err) {
    return fail(err);
  }
}
