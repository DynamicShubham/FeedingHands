import crypto from "node:crypto";
import { AppError } from "@/lib/errors";

interface RateBucket {
  timestamps: number[];
}

declare global {
  // eslint-disable-next-line no-var
  var __fhRateBuckets: Map<string, RateBucket> | undefined;
}

function getRateMap(): Map<string, RateBucket> {
  if (!globalThis.__fhRateBuckets) {
    globalThis.__fhRateBuckets = new Map();
  }
  return globalThis.__fhRateBuckets;
}

/**
 * Sliding-window in-process rate limiter for single-node runtime.
 * Replace with Upstash Redis / Postgres counter for multi-instance serverless hosting.
 */
export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs = 60_000
): void {
  const now = Date.now();
  const map = getRateMap();
  const existing = map.get(bucketKey) ?? { timestamps: [] };
  const recent = existing.timestamps.filter((t) => now - t < windowMs);
  if (recent.length >= maxRequests) {
    throw new AppError(
      "RATE_LIMITED",
      429,
      "Too many requests. Please wait a moment and try again."
    );
  }
  recent.push(now);
  map.set(bucketKey, { timestamps: recent });
}

/**
 * Enforces same-origin on browser mutation requests when an Origin header is present.
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  if (!origin) return;

  const host = req.headers.get("host");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host === host) return;
    if (appUrl && originUrl.origin === new URL(appUrl).origin) return;
  } catch {
    // malformed origin falls through to reject
  }

  throw new AppError(
    "FORBIDDEN",
    403,
    "Cross-origin mutation request rejected."
  );
}

export function hashPayload(value: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");
}
