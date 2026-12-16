import { z } from "zod";

export const FoodTypeEnum = z.enum([
  "vegetarian",
  "non_vegetarian",
  "vegan",
  "unknown",
]);

export const AllergenStatusEnum = z.enum([
  "known",
  "confirmed_none",
  "unknown",
]);

export const AiExtractionResultSchema = z
  .object({
    food_name: z.string().trim().min(1).max(120).nullable(),
    quantity: z.number().int().positive().max(10000).nullable(),
    unit: z.string().trim().min(1).max(30).nullable(),
    food_type: FoodTypeEnum,
    location_text: z.string().trim().min(1).max(300).nullable(),
    collection_deadline_text: z.string().trim().min(1).max(120).nullable(),
    food_expiry_text: z.string().trim().min(1).max(120).nullable(),
    allergens: z.array(z.string().trim().min(1).max(40)).max(20),
    allergen_status: AllergenStatusEnum,
    missing_fields: z.array(z.string()),
    clarification_questions: z.array(z.string()),
  })
  .strict();

export type AiExtractionResult = z.infer<typeof AiExtractionResultSchema>;

export const ExtractRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(3, "Please describe the surplus food (at least 3 characters).")
    .max(1000, "Description must be 1,000 characters or fewer."),
});

export const ListingInputSchema = z
  .object({
    food_name: z.string().trim().min(2, "Food name is required").max(120),
    total_quantity: z
      .number()
      .int("Quantity must be a whole number")
      .positive("Quantity must be greater than 0")
      .max(10000, "Maximum 10,000 portions per listing"),
    unit: z.string().trim().min(1, "Unit is required").max(30),
    food_type: FoodTypeEnum,
    allergen_status: AllergenStatusEnum,
    allergens: z.array(z.string().trim().min(1).max(40)).max(20),
    pickup_address: z
      .string()
      .trim()
      .min(3, "Pickup location is required")
      .max(300),
    collection_deadline: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Valid collection deadline date/time is required",
      }),
    food_expiry: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Food expiry must be a valid date/time",
      })
      .nullable()
      .optional(),
    notes: z.string().trim().max(400).nullable().optional(),
    donor_confirmed: z.literal(true, {
      errorMap: () => ({
        message: "You must explicitly confirm the listing details before saving.",
      }),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.allergen_status === "known" && data.allergens.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allergens"],
        message: "List at least one allergen when status is 'known'.",
      });
    }
    if (data.allergen_status === "confirmed_none" && data.allergens.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allergens"],
        message: "Remove allergens or switch allergen status to 'known'.",
      });
    }
    if (data.food_expiry) {
      const deadlineMs = Date.parse(data.collection_deadline);
      const expiryMs = Date.parse(data.food_expiry);
      if (deadlineMs > expiryMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["collection_deadline"],
          message: "Collection deadline cannot be later than food expiry.",
        });
      }
    }
  });

export type ListingInput = z.infer<typeof ListingInputSchema>;

export const LocationResolveSchema = z.object({
  address: z.string().trim().min(3, "Enter a pickup address or description").max(300),
});

export const LocationConfirmSchema = z.object({
  pickup_address: z.string().trim().min(3, "Pickup address is required").max(300),
  area_label: z.string().trim().min(2).max(120).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  mode: z.enum(["geocoded", "manual_text_confirmed"]),
  confirmed: z.literal(true, {
    errorMap: () => ({
      message: "Confirm the pickup location before publishing.",
    }),
  }),
});

export const ReserveInputSchema = z.object({
  listing_id: z.string().min(1, "Listing ID is required"),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .positive("Quantity must be at least 1")
    .max(500),
});

export const VerifyPickupSchema = z.object({
  code: z.string().trim().min(5, "Enter or scan a valid pickup code").max(300),
});

export const ListingPatchSchema = z
  .object({
    food_name: z.string().trim().min(2).max(120).optional(),
    total_quantity: z.number().int().positive().max(10000).optional(),
    unit: z.string().trim().min(1).max(30).optional(),
    food_type: FoodTypeEnum.optional(),
    allergen_status: AllergenStatusEnum.optional(),
    allergens: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    pickup_address: z.string().trim().min(3).max(300).optional(),
    collection_deadline: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Valid collection deadline is required",
      })
      .optional(),
    food_expiry: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Food expiry must be a valid date/time",
      })
      .nullable()
      .optional(),
    notes: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

export const ProfileUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(120),
    organisation_name: z.string().trim().max(160).optional().default(""),
    contact_phone: z.string().trim().max(40).optional().default(""),
  })
  .strict();

export const VerificationRequestSchema = z
  .object({
    verification_type: z.enum(["organisation", "student", "ngo"]).default("organisation"),
    details: z.record(z.string(), z.unknown()).default({}),
  })
  .strict();

export const AdminVerificationDecisionSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
    note: z.string().trim().max(500).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.status === "rejected" && (!val.note || val.note.length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "A rejection note is required.",
      });
    }
  });

export const ReportCreateSchema = z
  .object({
    listing_id: z.string().min(1).nullable().optional(),
    claim_id: z.string().min(1).nullable().optional(),
    reason: z.string().trim().min(5, "Please describe the issue (min 5 chars)").max(1000),
  })
  .strict();

export const AdminReportDecisionSchema = z
  .object({
    status: z.enum(["resolved", "dismissed"]),
    resolution_note: z.string().trim().max(500).optional(),
  })
  .strict();
