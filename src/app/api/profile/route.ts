import { ProfileUpdateSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { listMyVerifications, updateOwnProfile } from "@/services/admin";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const user = await requireDemoSession();
    checkRateLimit(`profile:get:${user.id}`, 30);
    const verifications = await listMyVerifications(user);
    return ok({ profile: user, verifications });
  } catch (err) {
    return fail(err);
  }
}

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireDemoSession();
    checkRateLimit(`profile:update:${user.id}`, 20);
    const body = await req.json();
    const parsed = ProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid profile details."
      );
    }

    const updated = await updateOwnProfile(user, parsed.data);
    return ok({ profile: updated });
  } catch (err) {
    return fail(err);
  }
}
