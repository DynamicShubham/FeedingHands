import { ReserveInputSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit, hashPayload } from "@/lib/security";
import { getClaimsForUser, reservePortions } from "@/services/claims";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const user = await requireDemoSession();
    checkRateLimit(`claims:list:${user.id}`, 60);
    const claims = await getClaimsForUser(user);
    return ok({ claims });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const claimer = await requireDemoSession("claimer");
    checkRateLimit(`claims:create:${claimer.id}`, 10);

    const idempotencyKey = req.headers.get("idempotency-key")?.trim();
    if (!idempotencyKey) {
      throw new AppError(
        "BAD_REQUEST",
        400,
        "Idempotency-Key header is required when reserving portions."
      );
    }

    const body = await req.json();
    const parsed = ReserveInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid reservation payload."
      );
    }

    const requestHash = hashPayload(parsed.data);
    const claim = await reservePortions(
      claimer,
      parsed.data.listing_id,
      parsed.data.quantity,
      { idempotencyKey, requestHash }
    );
    return ok({ claim }, 201);
  } catch (err) {
    return fail(err);
  }
}
