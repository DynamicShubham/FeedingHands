import { ReportCreateSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { createReport } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireDemoSession();
    checkRateLimit(`reports:create:${user.id}`, 5);
    const body = await req.json();
    const parsed = ReportCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid report details."
      );
    }

    const report = await createReport(user, parsed.data);
    return ok({ report }, 201);
  } catch (err) {
    return fail(err);
  }
}
