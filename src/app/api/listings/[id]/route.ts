import { ListingPatchSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { getListingById, updateListing } from "@/services/listings";
import { requireDemoSession } from "@/services/session";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const listing = getListingById(id);
    return ok({ listing });
  } catch (err) {
    return fail(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const donor = await requireDemoSession("donor");
    checkRateLimit(`listings:patch:${donor.id}`, 20);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = ListingPatchSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid listing update."
      );
    }

    const listing = updateListing(donor, id, parsed.data);
    return ok({ listing });
  } catch (err) {
    return fail(err);
  }
}
