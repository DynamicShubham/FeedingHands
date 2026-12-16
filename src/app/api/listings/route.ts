import { ListingInputSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import {
  createListing,
  getDonorListings,
  getPublicFeed,
} from "@/services/listings";
import { getDemoSession, requireDemoSession } from "@/services/session";
import type { FoodType } from "@/types/domain";

export async function GET(req: Request) {
  try {
    const session = await getDemoSession();
    checkRateLimit(`listings:list:${session?.id || "anon"}`, 60);
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";

    if (mine) {
      const donor = await requireDemoSession("donor");
      const listings = await getDonorListings(donor);
      return ok({ listings });
    }

    const foodTypeParam = searchParams.get("food_type") || "all";
    const allowedFoodTypes = new Set([
      "all",
      "vegetarian",
      "non_vegetarian",
      "vegan",
      "unknown",
    ]);
    const food_type = allowedFoodTypes.has(foodTypeParam)
      ? (foodTypeParam as FoodType | "all")
      : "all";

    const only_available = searchParams.get("only_available") !== "false";
    const exclude_unknown_allergens =
      searchParams.get("exclude_unknown_allergens") === "true";
    const exclude_allergen = searchParams.get("exclude_allergen") || undefined;
    const query = searchParams.get("q") || undefined;
    const limit = Number(searchParams.get("limit") || 20);
    const offset = Number(searchParams.get("cursor") || 0);
    const clampedLimit = Math.min(
      Math.max(Number.isFinite(limit) ? limit : 20, 1),
      50
    );
    const safeOffset = Math.max(Number.isFinite(offset) ? offset : 0, 0);

    const listings = await getPublicFeed(
      {
        food_type,
        only_available,
        exclude_unknown_allergens,
        exclude_allergen,
        query,
        limit: clampedLimit,
        offset: safeOffset,
      },
      session
    );
    return ok({
      listings,
      next_cursor:
        listings.length === clampedLimit
          ? String(safeOffset + listings.length)
          : null,
    });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const donor = await requireDemoSession("donor");
    checkRateLimit(`listings:create:${donor.id}`, 20);
    const body = await req.json();
    const parsed = ListingInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        422,
        parsed.error.issues[0]?.message || "Please check all listing fields."
      );
    }

    const listing = await createListing(donor, parsed.data);
    return ok({ listing }, 201);
  } catch (err) {
    return fail(err);
  }
}
