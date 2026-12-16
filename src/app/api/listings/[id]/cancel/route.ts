import { fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { cancelListing } from "@/services/listings";
import { requireDemoSession } from "@/services/session";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const donor = await requireDemoSession("donor");
    checkRateLimit(`listings:cancel:${donor.id}`, 10);
    const { id } = await context.params;
    const listing = await cancelListing(donor, id);
    return ok({ listing });
  } catch (err) {
    return fail(err);
  }
}
