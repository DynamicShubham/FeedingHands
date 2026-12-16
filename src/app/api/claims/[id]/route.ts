import { fail, ok } from "@/lib/errors";
import { getClaimForParticipant } from "@/services/claims";
import { requireDemoSession } from "@/services/session";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDemoSession();
    const { id } = await context.params;
    const claim = await getClaimForParticipant(user, id);
    return ok({ claim });
  } catch (err) {
    return fail(err);
  }
}
