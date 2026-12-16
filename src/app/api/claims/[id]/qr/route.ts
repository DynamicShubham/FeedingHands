import { fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { issuePickupToken } from "@/services/pickup-token";
import { requireDemoSession } from "@/services/session";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertSameOrigin(req);
    const claimer = await requireDemoSession("claimer");
    checkRateLimit(`claims:qr:${claimer.id}`, 5);
    const { id } = await context.params;
    const issued = await issuePickupToken(claimer, id);
    return ok(issued, 200, { "Cache-Control": "no-store" });
  } catch (err) {
    return fail(err);
  }
}
