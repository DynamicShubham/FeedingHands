import { ExtractRequestSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { extractDonationWithAi } from "@/services/ai";
import { requireDemoSession } from "@/services/session";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const donor = await requireDemoSession("donor");
    checkRateLimit(`ai:extract:${donor.id}`, 10);
    const body = await req.json();
    const parsed = ExtractRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid extraction input."
      );
    }

    const result = await extractDonationWithAi(parsed.data.message);
    return ok(result);
  } catch (err) {
    return fail(err);
  }
}
