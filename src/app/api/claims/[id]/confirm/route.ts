import { fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { confirmClaimParticipant } from "@/services/pickup-token";
import { requireDemoSession } from "@/services/session";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const user = await requireDemoSession();
    checkRateLimit(`claims:confirm:${user.id}`, 10);
    const { id } = await context.params;
    const claim = await confirmClaimParticipant(user, id);
    return ok({ claim });
  } catch (err) {
    return fail(err);
  }
}
