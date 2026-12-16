import { AppError } from "@/lib/errors";

export function mapSupabaseError(
  err: { message?: string; code?: string } | null | undefined,
  fallbackMessage = "Database operation failed."
): never {
  const msg = (err?.message || "").toUpperCase();

  if (msg.includes("UNAUTHENTICATED")) {
    throw new AppError("UNAUTHENTICATED", 401, "Please sign in first.");
  }
  if (msg.includes("FORBIDDEN")) {
    throw new AppError(
      "FORBIDDEN",
      403,
      "You do not have permission or verified contact status for this action."
    );
  }
  if (msg.includes("NOT_FOUND")) {
    throw new AppError("NOT_FOUND", 404, "Requested record was not found.");
  }
  if (msg.includes("INSUFFICIENT_STOCK")) {
    throw new AppError(
      "INSUFFICIENT_STOCK",
      409,
      "Requested portions are no longer available."
    );
  }
  if (msg.includes("TOKEN_USED")) {
    throw new AppError(
      "TOKEN_USED",
      409,
      "This pickup code has already been used and cannot be reused."
    );
  }
  if (msg.includes("TOKEN_EXPIRED")) {
    throw new AppError(
      "TOKEN_EXPIRED",
      422,
      "This pickup code has expired. Ask the claimer to generate a new code."
    );
  }
  if (msg.includes("TOKEN_INVALID")) {
    throw new AppError(
      "TOKEN_INVALID",
      422,
      "Invalid pickup credential."
    );
  }
  if (msg.includes("INVALID_STATE")) {
    throw new AppError(
      "INVALID_STATE",
      409,
      "Action is not allowed in the current state."
    );
  }
  if (msg.includes("INVALID_QUANTITY") || msg.includes("VALIDATION_ERROR")) {
    throw new AppError(
      "VALIDATION_ERROR",
      422,
      "Submitted values failed validation or cutoff checks."
    );
  }

  throw new AppError("INTERNAL", 500, err?.message || fallbackMessage);
}
