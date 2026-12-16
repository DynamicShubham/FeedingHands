# Low-Level Design (All Proposed)

No functions exist yet. Schema and SQL functions: [Database](../03-architecture/DATABASE_DESIGN.md). Contracts: [API](API_SPECIFICATION.md).

## Modules
| Module | Files (under `src/`) | Functions | Depends on |
|---|---|---|---|
| Auth | `lib/supabase/{client,server,admin}.ts`, `services/auth.ts`, `proxy.ts` | `signUp`, `signIn`, `signOut`, `getSession`, `requireRole` | Supabase |
| AI extraction | `services/ai/{extract,prompt}.ts`, `features/donation/schema.ts` | `extractDonationDetails`, `validateExtraction`, `getClarifications` | OpenAI, Zod |
| Location | `services/location.ts` | `suggestPlaces`, `geocodeAddress`, `confirmPickupLocation` | Google |
| Listings | `services/listings.ts` | `createListing`, `updateListing`, `publishListing`, `getActiveListings`, `cancelListing`, `expireListings` | DB, Location |
| Claims | `services/claims.ts` | `reservePortions`, `cancelClaim`, `getMyClaims` | DB |
| QR | `services/pickup-token.ts` | `issuePickupToken`, `verifyPickupToken`, `consumePickupToken` (inside `verify_pickup`) | `node:crypto`, DB |
| Confirmation | `services/confirmation.ts` | `confirmHandover`, `confirmReceipt`, `completeClaim` (inside `confirm_claim`) | DB |
| Analytics | `services/analytics.ts` | `getDonorStats`, `getClaimerStats`, `getPlatformStats` | DB |
| Admin | `services/admin.ts` | `reviewVerification`, `resolveReport`, `listAuditLogs` | DB |

In Next.js 16 the request interceptor file is `proxy.ts` (formerly `middleware.ts`). It is not the only authorization check.

## Types and validation
```ts
export type ListingStatus = 'draft'|'pending_confirmation'|'active'|'full'|'expired'|'cancelled';
export type ClaimStatus = 'reserved'|'pickup_pending'|'collected'|'cancelled'|'expired';

export const ListingInput = z.object({
  food_name: z.string().trim().min(1).max(120),
  total_quantity: z.number().int().positive().max(10000),
  unit: z.string().trim().min(1).max(30),
  food_type: z.enum(['vegetarian','non_vegetarian','vegan','unknown']),
  allergen_status: z.enum(['known','confirmed_none','unknown']),
  allergens: z.array(z.string().trim().min(1).max(40)).max(20),
  pickup_address: z.string().trim().min(3).max(300),
  collection_deadline: z.string().datetime({ offset: true }),
  food_expiry: z.string().datetime({ offset: true }),
}); // plus refinements for BR-02 and allergen consistency
```
The maximums are proposals.

## State management
Server data is fetched in server components or with simple client fetching and refetch on focus. Forms use React Hook Form with Zod. The extraction draft lives in component state until saved. No global store is needed.

## Listing state machine
```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> pending_confirmation: details confirmed
  pending_confirmation --> active: pin confirmed and publish
  active --> full: stock reaches 0
  full --> active: claim cancelled, still valid
  draft --> cancelled
  pending_confirmation --> cancelled
  active --> cancelled
  full --> cancelled
  pending_confirmation --> expired
  active --> expired
  full --> expired
```
The blueprint writes these in upper case; storage uses lower case. `full → active` is an addition.

Edits: allowed while `active` except reducing total below what is already claimed. Changing the address clears the pin and returns the listing to `pending_confirmation`, permitted only with no open claims.

## Claim state machine
```mermaid
stateDiagram-v2
  [*] --> reserved
  reserved --> pickup_pending: token verified
  pickup_pending --> collected: handover and receipt
  reserved --> cancelled: claimer or listing cancelled
  reserved --> expired: deadline passed
  pickup_pending --> cancelled: listing cancelled
  pickup_pending --> expired: admin resolution only
```
The blueprint does not define when `pickup_pending` starts; entry on successful verification is proposed.

## Business logic
- **Reserve:** see `reserve_portions`. Full sequence in [System architecture](../03-architecture/SYSTEM_ARCHITECTURE.md#reservation). Stock is restored only by the transition that moves a claim out of `reserved`, so it happens once.
- **Issue token:** `randomBytes(32).toString('base64url')`; store SHA-256; `expires_at = min(now + TTL, collection_deadline)`. QR payload `fh1.<claim_id>.<token>`; no personal data.
- **Verify:** lock claim; check donor owns listing, claim `reserved`, listing `active` or `full`, cutoffs in future; `update pickup_tokens set used_at = now() where claim_id=? and token_hash=? and used_at is null and revoked_at is null and expires_at > now()`; zero rows means reject.
- **Confirm:** derive type from caller (donor = handover, claimer = receipt); insert ignoring duplicates; if both exist, update to `collected` where status is `pickup_pending`.
- **Time:** parse relative times in the donor's timezone, show the full date to the donor, store `timestamptz`. A time already past is asked about, never rolled to tomorrow silently.

## Errors
Services throw `AppError(code, status)`; one handler maps to the response envelope. Database exception names map to codes; raw errors are logged with a request ID, never returned.

## Module dependencies
UI → route handlers → services → database/integrations. Services do not import UI. Only `services/ai`, `services/location` and `lib/supabase/admin` read secrets and are marked `server-only`.
