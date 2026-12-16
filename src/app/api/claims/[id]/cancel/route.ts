import { fail, ok } from "@/lib/errors";
import { cancelClaim } from "@/services/claims";
import { requireDemoSession } from "@/services/session";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const claimer = await requireDemoSession("claimer");
    const { id } = await context.params;
    const claim = cancelClaim(claimer, id);
    return ok({ claim });
  } catch (err) {
    return fail(err);
  }
}
