import { VerifyPickupSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { verifyPickupCode } from "@/services/pickup-token";
import { requireDemoSession } from "@/services/session";

export async function POST(req: Request) {
  try {
    const donor = await requireDemoSession("donor");
    const body = await req.json();
    const parsed = VerifyPickupSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Enter or scan a pickup code."
      );
    }

    const result = verifyPickupCode(donor, parsed.data.code);
    return ok(result);
  } catch (err) {
    return fail(err);
  }
}
