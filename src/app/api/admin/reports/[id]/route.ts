import { AdminReportDecisionSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { resolveReport } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const admin = await requireDemoSession("admin");
    checkRateLimit(`admin:reports:patch:${admin.id}`, 30);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = AdminReportDecisionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid report decision."
      );
    }

    const report = await resolveReport(admin, id, parsed.data);
    return ok({ report });
  } catch (err) {
    return fail(err);
  }
}
