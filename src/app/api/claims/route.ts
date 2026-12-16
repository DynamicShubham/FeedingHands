import { ReserveInputSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { getClaimsForUser, reservePortions } from "@/services/claims";
import { requireDemoSession } from "@/services/session";

export async function GET() {
  try {
    const user = await requireDemoSession();
    const claims = getClaimsForUser(user);
    return ok({ claims });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  try {
    const claimer = await requireDemoSession("claimer");
    const body = await req.json();
    const parsed = ReserveInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid reservation payload."
      );
    }

    const claim = reservePortions(
      claimer,
      parsed.data.listing_id,
      parsed.data.quantity
    );
    return ok({ claim }, 201);
  } catch (err) {
    return fail(err);
  }
}
