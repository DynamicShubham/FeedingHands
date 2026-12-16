import { fail, ok } from "@/lib/errors";
import { cancelListing } from "@/services/listings";
import { requireDemoSession } from "@/services/session";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const donor = await requireDemoSession("donor");
    const { id } = await context.params;
    const listing = cancelListing(donor, id);
    return ok({ listing });
  } catch (err) {
    return fail(err);
  }
}
