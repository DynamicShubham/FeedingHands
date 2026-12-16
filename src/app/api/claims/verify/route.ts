import { VerifyPickupSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { verifyPickupCode } from "@/services/pickup-token";
import { requireDemoSession } from "@/services/session";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const donor = await requireDemoSession("donor");
    checkRateLimit(`claims:verify:${donor.id}`, 10);
    const body = await req.json();
    const parsed = VerifyPickupSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Enter or scan a pickup code."
      );
    }

    const result = await verifyPickupCode(donor, parsed.data.code);
    return ok(result);
  } catch (err) {
    return fail(err);
  }
}
