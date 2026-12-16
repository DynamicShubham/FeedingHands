import { fail, ok } from "@/lib/errors";
import { getListingById } from "@/services/listings";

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
