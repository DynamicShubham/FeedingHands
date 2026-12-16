import { fail, ok } from "@/lib/errors";
import { confirmClaimParticipant } from "@/services/pickup-token";
import { requireDemoSession } from "@/services/session";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDemoSession();
    const { id } = await context.params;
    const claim = confirmClaimParticipant(user, id);
    return ok({ claim });
  } catch (err) {
    return fail(err);
  }
}
