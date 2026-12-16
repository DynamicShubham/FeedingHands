# API Specification

**No API routes exist. All contracts are PROPOSED.** Rows marked ★ are added beyond the blueprint inventory to cover required workflows.

## Conventions
- Base path `/api`; JSON; `snake_case`.
- Auth: Supabase session cookie (`Content-Type: application/json`). Mutations check `Origin`.
- Success: `{"success": true, "data": ...}`. Error: `{"success": false, "error": {"code": "...", "message": "..."}}`.
- Lists: `?limit=20&cursor=...` (max 50).
- Rate limits are proposed, per user per minute unless stated.

| Code | HTTP | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 422 | Bad field values |
| `BAD_REQUEST` | 400 | Malformed body |
| `UNAUTHENTICATED` | 401 | No valid session |
| `FORBIDDEN` | 403 | Role, ownership or verification |
| `NOT_FOUND` | 404 | Missing, or hidden from caller |
| `INSUFFICIENT_STOCK`, `INVALID_STATE`, `TOKEN_USED` | 409 | Conflict |
| `TOKEN_INVALID`, `TOKEN_EXPIRED` | 422 | Credential rejected |
| `RATE_LIMITED` | 429 | Slow down |
| `AI_UNAVAILABLE`, `GEOCODING_UNAVAILABLE` | 503 | Use fallback |
| `INTERNAL` | 500 | Includes request ID |

All endpoints may return 401, 429 and 500; the table lists specific errors.

## Endpoint summary
| Method and URL | Purpose | Authorization | Specific errors | Limit | Idempotency |
|---|---|---|---|---|---|
| POST `/api/ai/extract` | Extract fields | Donor | 422, 503 | 10 | Safe to repeat; costs money |
| POST `/api/listings` | Create confirmed listing | Verified donor | 403, 422 | 20 | `Idempotency-Key` recommended |
| GET `/api/listings` | Active feed; donor `?mine=true` | Claimer, donor (own), admin | 422 | 60 | Read |
| GET `/api/listings/:id` | Detail | Signed in, field-filtered | 404 | 60 | Read |
| PATCH `/api/listings/:id` | Edit own | Owner | 403, 409, 422 | 20 | Same patch is harmless |
| POST `/api/listings/:id/location` ★ | Geocode or confirm pin | Owner | 409, 422, 503 | 20 | Overwrites |
| POST `/api/listings/:id/publish` ★ | Publish | Verified owner | 403, 409, 422 | 10 | Repeat returns current |
| POST `/api/listings/:id/cancel` ★ | Cancel listing | Owner | 409 | 10 | Repeat returns current |
| POST `/api/claims` | Reserve | Verified claimer | 403, 409 | 10 | `Idempotency-Key` required |
| GET `/api/claims` | Own claims (donor: on own listings) | Signed in | - | 60 | Read |
| POST `/api/claims/:id/cancel` ★ | Cancel claim | Claim owner | 403, 409 | 10 | Stock restored once |
| POST `/api/claims/:id/qr` | Issue credential | Claim owner | 403, 409 | 5 | Each call revokes the previous |
| POST `/api/claims/:id/verify` | Verify scan | Listing donor | 403, 409, 422 | 10, plus per claim | Second use `TOKEN_USED` |
| POST `/api/claims/:id/confirm` | Handover or receipt | Participant | 403, 409 | 10 | Repeat returns current |
| GET `/api/dashboard` | Role metrics | Signed in | - | 30 | Read |
| GET, PATCH `/api/profile` ★ | Own profile | Self | 422 | 20 | Yes |
| POST `/api/verifications` ★ | Request review | Donor, claimer | 409, 422 | 3 | One pending |
| GET `/api/admin/verifications`, PATCH `.../:id` ★ | Review | Admin | 403, 409 | 30 | Decision is final |
| POST `/api/reports` ★ | File report | Signed in | 422 | 5 | No |
| GET `/api/admin/reports`, PATCH `.../:id` ★ | Moderate | Admin | 403, 409 | 30 | Yes |
| GET `/api/admin/audit-logs` ★ | Read audit | Admin | 403 | 30 | Read |

Registration and login use Supabase Auth directly, not custom routes.

## Request and response examples

### POST /api/ai/extract
`message`: string, 1 to 1,000 characters.
```json
{"message": "40 veg thalis at KES College canteen, collect before 4 PM"}
```
```json
{"success": true, "data": {
  "fields": {"food_name": "Veg Thali", "quantity": 40, "unit": "portions", "food_type": "vegetarian",
    "location_text": "KES College canteen", "collection_deadline_text": "before 4 PM",
    "collection_deadline": "2026-12-16T16:00:00+05:30", "food_expiry_text": null, "food_expiry": null,
    "allergens": [], "allergen_status": "unknown"},
  "missing_fields": ["food_expiry", "allergens"],
  "clarification_questions": ["Until what time is the food safe to eat?", "Are any known allergens present?"]}}
```
The donor must still confirm the resolved date. See [Agent spec](../05-ai-agents/AGENT_SPEC.md).

### POST /api/listings
Body: `ListingInput` in [LLD](LLD.md). Response 201: `{"id": "<uuid>", "status": "pending_confirmation"}`.

### PATCH /api/listings/:id
Partial `ListingInput`. `status`, `donor_id` and `available_quantity` are rejected.

### Location, publish, cancel
Location: `{"address": "..."}` returns candidates; `{"latitude": 0, "longitude": 0, "address": "...", "confirmed": true}` saves. Publish and cancel take no body and return `{"id","status"}`.

### GET /api/listings
Query: `food_type`, `exclude_allergen`, `lat`, `lng`, `radius_km`. Items: `id, food_name, unit, available_quantity, food_type, allergens, allergen_status, collection_deadline, food_expiry, area_label, distance_km`. No exact address. Excluding an allergen must also exclude `unknown` listings. `area_label` and distance need a column or derivation still to be designed.

### POST /api/claims
`{"listing_id": "<uuid>", "quantity": 3}` → 201 `{"id":"<uuid>","status":"reserved","quantity":3}`. Failure:
```json
{"success": false, "error": {"code": "INSUFFICIENT_STOCK", "message": "The requested quantity is no longer available."}}
```

### POST /api/claims/:id/qr
No body. `{"qr_payload": "fh1.<claim_id>.<token>", "expires_at": "<timestamp>"}`. Send `Cache-Control: no-store`.

### POST /api/claims/:id/verify
`{"token": "<token>"}` → `{"status": "pickup_pending", "quantity": 3, "claimer_name": "..."}`. The client splits the QR payload.

### POST /api/claims/:id/confirm
No body; the confirmation type comes from the caller. → `{"status": "pickup_pending", "handover_confirmed": true, "receipt_confirmed": false}`.

### GET /api/claims and /api/dashboard
Claims: `id, listing_id, food_name, quantity, status, created_at`. Dashboard (donor): `{"active_listings":1,"open_claims":2,"portions_rescued":12}`; `portions_rescued` sums `collected` claim quantities.

### Profile, verification, reports, admin
`PATCH /api/profile`: `name`, `organisation_name`, `contact_phone`. `POST /api/verifications`: `{"verification_type":"organisation","details":{}}`. Admin verification PATCH: `{"status":"approved|rejected","note":"..."}`. `POST /api/reports`: `{"listing_id"?, "claim_id"?, "reason"}`. Admin report PATCH: `{"status":"resolved|dismissed"}`.
