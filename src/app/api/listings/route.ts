import { ListingInputSchema } from "@/features/donation/schema";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import {
  createListing,
  getDonorListings,
  getPublicFeed,
} from "@/services/listings";
import { requireDemoSession } from "@/services/session";
import type { FoodType } from "@/types/domain";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const mine = searchParams.get("mine") === "true";

    if (mine) {
      const donor = await requireDemoSession("donor");
      return ok({ listings: getDonorListings(donor.id) });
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

    const listings = getPublicFeed({
      food_type,
      only_available,
      exclude_unknown_allergens,
      exclude_allergen,
      query,
      limit: Number.isFinite(limit) ? limit : 20,
      offset: Number.isFinite(offset) ? offset : 0,
    });
    return ok({
      listings,
      next_cursor: listings.length === Math.min(Math.max(limit || 20, 1), 50)
        ? String((Number.isFinite(offset) ? offset : 0) + listings.length)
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

    const listing = createListing(donor, parsed.data);
    return ok({ listing }, 201);
  } catch (err) {
    return fail(err);
  }
}
