import { LocationConfirmSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { confirmListingLocation } from "@/services/listings";
import { requireDemoSession } from "@/services/session";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const donor = await requireDemoSession("donor");
    const { id } = await context.params;
    const body = await req.json();
    const parsed = LocationConfirmSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid location confirmation."
      );
    }

    const listing = confirmListingLocation(donor, id, parsed.data);
    return ok({ listing });
  } catch (err) {
    return fail(err);
  }
}
