# Demo Script (about 6 minutes)

For use **after** the features are built. Nothing here has been run.

## Preparation
- Deployed build; phone (claimer) and laptop or second phone (donor) with camera permission tested.
- Seeded accounts labelled "Demo": one donor, two claimers, admin, all `contact_verified`.
- A listing with exactly 10 portions; an AI-off switch for the preview environment (to be built); screen recording as backup.

| # | Step | Say or do | Expected | If it fails |
|---|---|---|---|---|
| 1 | Donor registration | Show sign up, then use the verified account | Donor dashboard | Use seeded account |
| 2 | Plain-text entry | "40 veg thalis at KES College canteen, collect before 4 PM" | Draft appears | Enter manually |
| 3 | Extraction | Point out fields and unknown allergens | 40, vegetarian, location, 4 PM | Edit fields |
| 4 | Clarification | Answer expiry and allergens | Gaps cleared | Fill form |
| 5 | Confirmation | Edit one field, confirm | pending_confirmation | Retry |
| 6 | Map | Drag pin, confirm, publish | Listing active | Manual pin; seeded listing |
| 7 | Discovery | Claimer opens feed | Listing with portions left | Refresh |
| 8 | Reservation | Reserve 3 | 37 remain | Seeded claim |
| 9 | QR | Show pickup code | QR and countdown | New code |
| 10 | Verification | Donor scans | pickup_pending | Paste code |
| 11 | Confirmation | Both confirm | collected | Refresh both |
| 12 | Impact | Donor dashboard | 3 portions rescued | Show history |
| 13 | Overselling | On 10-portion listing, both claimers submit 7 | One succeeds, one "only 3 left" | Run concurrency test script |
| 14 | AI failure | Turn AI off, extract | "AI unavailable", manual form, publish works | Show recording |

Set times relative to the demo slot: "before 4 PM" after 4 PM should trigger a clarification, not publish.
