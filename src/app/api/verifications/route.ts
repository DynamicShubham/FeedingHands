import { VerificationRequestSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { listMyVerifications, submitVerification } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const user = await requireDemoSession();
    const verifications = await listMyVerifications(user);
    return ok({ verifications });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireDemoSession();
    checkRateLimit(`verifications:create:${user.id}`, 3);
    const body = await req.json();
    const parsed = VerificationRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid verification request."
      );
    }

    const verification = await submitVerification(user, parsed.data);
    return ok({ verification }, 201);
  } catch (err) {
    return fail(err);
  }
}
