import { LocationResolveSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { resolvePickupAddress } from "@/services/location";
import { requireDemoSession } from "@/services/session";

export async function POST(req: Request) {
  try {
    await requireDemoSession("donor");
    const body = await req.json();
    const parsed = LocationResolveSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Invalid address."
      );
    }

    const result = await resolvePickupAddress(parsed.data.address);
    return ok(result);
  } catch (err) {
    return fail(err);
  }
}
