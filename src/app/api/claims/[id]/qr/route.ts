import { fail, ok } from "@/lib/errors";
import { issuePickupToken } from "@/services/pickup-token";
import { requireDemoSession } from "@/services/session";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const claimer = await requireDemoSession("claimer");
    const { id } = await context.params;
    const issued = issuePickupToken(claimer, id);
    return ok(issued, 200, { "Cache-Control": "no-store" });
  } catch (err) {
    return fail(err);
  }
}
