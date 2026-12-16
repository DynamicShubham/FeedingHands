import { fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { cancelClaim } from "@/services/claims";
import { requireDemoSession } from "@/services/session";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const claimer = await requireDemoSession("claimer");
    checkRateLimit(`claims:cancel:${claimer.id}`, 10);
    const { id } = await context.params;
    const claim = await cancelClaim(claimer, id);
    return ok({ claim });
  } catch (err) {
    return fail(err);
  }
}
