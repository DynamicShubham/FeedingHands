# UI/UX Guidelines (Proposed)

Tokens and components: [Design system](DESIGN_SYSTEM.md). Layouts: [Wireframes](WIREFRAMES.md).

## Global rules
- **Navigation.** Donor: Overview, Create, Listings, Claims, Verify, History/Profile. Claimer: Explore, My reservations, History, Profile. Admin: Overview, Verifications, Reports, Monitoring, Audit log.
- **Validation.** Validate on blur and submit; repeat on the server; keep typed input after errors.
- **Loading.** Skeletons for lists; button spinners for actions; block double submit.
- **Empty.** Say why and offer the next action.
- **Error.** Say what happened and what to do; no stack traces or codes alone.
- **Success.** Inline confirmation or toast, plus the updated status.
- **Offline.** Show a banner; never show a reservation as made until the server confirms.
- **Mobile.** One column, thumb-reachable primary action.
- **Accessibility.** Announce async results with `aria-live`; provide text alternatives to map and QR.

## Screen behaviour
| Screen | Key behaviour | Empty / error / success |
|---|---|---|
| Landing | Explain in one line; "Donate food" and "Find food" | Static |
| Authentication | Email and password; generic failure message | "Check your email" after sign up |
| Role selection | Donor or Claimer only, with consequences explained | Cannot proceed without choice |
| Donor dashboard | Open listings, incoming claims, portions rescued | "No listings yet" with Create |
| Claimer dashboard | Active reservations first, with time left | "Nothing reserved" with Explore |
| Admin dashboard | Queue counts | "Queue clear" |
| Donation creation | Large text box, example, "Enter manually" always visible | AI failure keeps text and opens form |
| AI preview | Editable; missing fields highlighted with question; expiry and deadline separate; allergen choice defaults to Unknown | Publish disabled with list of gaps |
| Map confirmation | Address beside pin; draggable; explicit "This is the pickup point" | Maps failure: keep address, block publish until coordinates confirmed by another method (manual lat/lng entry is TBD) |
| Discovery | Sort by soonest cutoff; filters; approximate area before reserving | "No food available right now" |
| Reservation | Stepper capped at remaining; summary of allergens and deadline | On 409 refresh quantity and explain |
| QR pickup | Large high-contrast QR, expiry countdown, copy code, "Get new code" | Expired code prompts reissue |
| Verification | Camera scan or paste; show claimer display name and quantity before confirming | Camera denied: paste field |
| History | Filter by status | "No past activity" |
| Profile | Editable contact fields; verification level read-only | Save confirmation |

## Feedback wording
- Verified scan: "Code verified. Hand over the food, then confirm."
- Waiting: "Waiting for the claimer to confirm receipt."
- Insufficient stock: "Only 3 portions are left."
