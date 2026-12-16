# Product Requirements Document

Status: **Proposed**. Source: hackathon blueprint v1.0, expanded where noted.

## Vision
Surplus food reaches someone who needs it before it has to be thrown away, through a process both sides can trust.

## Problem
Nearby people and organisations do not learn that surplus food exists, where to collect it, or how much remains.

## Goals and measurable objectives
Targets are proposals for the team to confirm; no baseline has been measured.

| Goal | Objective (demo / pilot) |
|---|---|
| Fast listing | Donor publishes from plain text in under 2 minutes |
| No overselling | 0 oversold portions in concurrency tests |
| Trusted pickup | 100% of `collected` claims have a verified token and both confirmations |
| Resilience | Listing can be published with AI disabled |
| Impact visibility | Dashboard portion counts equal database records |

## Users and permissions
| Action | Donor | Claimer | Admin |
|---|:-:|:-:|:-:|
| Create/edit own listing | Yes | No | No |
| Browse active listings | Own only | Yes | All |
| Reserve portions | No | Yes | No |
| Issue pickup QR | No | Own claim | No |
| Verify QR, confirm handover | Own listings | No | No |
| Confirm receipt | No | Own claim | No |
| Cancel claim | No | Own | TBD |
| Review verification/reports, read audit log | No | No | Yes |

One role per account is assumed. Admin cannot be self-assigned. See [personas](USER_PERSONAS.md).

## Functional requirements
FR-001 to FR-011 correspond to blueprint FR-01 to FR-11. FR-012 onward were added to cover workflows the blueprint describes but does not number.

| ID | Priority | Requirement and user story | Acceptance criteria |
|---|---|---|---|
| FR-001 | P0 | As a user I register and log in with a role | Correct role interface; other roles' pages and APIs refused |
| FR-002 | P0 | As a donor I describe food in plain text | Valid structured fields; invalid model output rejected |
| FR-003 | P0 | As a donor I answer questions and review | Missing fields surfaced; nothing publishes without confirmation |
| FR-004 | P0 | As a donor I confirm the pickup pin | No confirmed pin, no publish |
| FR-005 | P0 | As a claimer I see available food | Only `active`, unexpired listings; sorted by urgency |
| FR-006 | P0 | As a claimer I reserve portions | Concurrent requests never exceed stock |
| FR-007 | P0 | As a claimer I get a pickup QR | Claim-bound, expiring, single-use, checked on server |
| FR-008 | P0 | As both parties we confirm collection | `collected` exactly once, only after verification and both confirmations |
| FR-009 | P1 | As a user I see my metrics | Derived from stored records |
| FR-010 | P1 | As an admin I review verification | Status changes recorded with reviewer |
| FR-011 | P1 | As an admin I audit sensitive actions | Event written for each |
| FR-012 | P1 | As a claimer I cancel a reservation | Allowed from `reserved`; stock restored once |
| FR-013 | P1 | As a donor I cancel a listing | Open claims cancelled, tokens revoked |
| FR-014 | P0 | Listings and claims expire | Past cutoff cannot be reserved or verified |
| FR-015 | P0 | As a donor I enter a listing manually | Works without AI |
| FR-016 | P2 | As a user I report a problem | Admin can see and resolve it |
| FR-017 | P2 | As a claimer I filter the feed | By distance, diet category, known allergens |
| FR-018 | P1 | As a user I manage my profile | Own profile only; role and verification not editable |

## Non-functional requirements
| ID | Priority | Requirement | Acceptance |
|---|---|---|---|
| NFR-001 | P0 | Security | Server checks plus RLS on every exposed table |
| NFR-002 | P0 | Consistency | Reservation and claim in one transaction |
| NFR-003 | P0 | Reliability | AI or Maps failure shows a usable fallback |
| NFR-004 | P1 | Usability | Core flows work at 360 px width |
| NFR-005 | P1 | Accessibility | WCAG 2.2 AA target |
| NFR-006 | P1 | Performance | Feed paginated and indexed; API p95 under 1 s excluding AI (proposed) |
| NFR-007 | P1 | Privacy | Minimum necessary pickup and profile data |
| NFR-008 | P1 | Maintainability | Typed contracts, migrations, recorded decisions |

## Business rules
- **BR-01** Publish requires food name, quantity > 0, unit, food type, allergen status, collection deadline, food expiry, confirmed pin.
- **BR-02** `food_expiry` is the donor's safety cutoff; `collection_deadline` is the pickup cutoff. Neither is inferred. The deadline must not be later than expiry.
- **BR-03** Allergen status is `known`, `confirmed_none` or `unknown`. `unknown` is displayed as "Allergens not confirmed".
- **BR-04** The database is the source of truth for stock.
- **BR-05** A scan alone does not prove handover.
- **BR-06** Email verification is contact verification only, not proof of an organisation.
- **BR-07** Publishing and reserving require `contact_verified` (proposed).

## MVP scope
P0 items, then P1 if time allows. Demo priority is one complete reliable journey.

## Out of scope
Automated legal or identity verification, fraud scoring or recommendation ML, delivery routing, native apps, payments or money donations.

## Constraints
Five-hour prototype, three people, third-party API quotas, browser camera access needs HTTPS or localhost.

## Risks and assumptions
| Risk | Response |
|---|---|
| Extraction errors | Schema validation and donor review |
| Unsafe food | Donor-confirmed expiry and allergens; platform makes no safety guarantee |
| Wrong location | Pin confirmation |
| Concurrent claims | Atomic function |
| QR screenshot shared | Short life, single use, donor sees claim details before confirming |
| Hoarding or no-shows | Per-claim limit (TBD), expiry, reports |
| Regulatory duties | **TBD:** check FSSAI surplus-food rules and India's data protection law before a real pilot |

Assumptions: surplus prepared food; donors are responsible for accuracy; claimers collect in person; India, `Asia/Kolkata`.

## Roadmap
Organisation onboarding → notifications → matching by distance and urgency → reliability indicators → analytics → multilingual input and multi-city.

Traceability to tests is in [TEST_PLAN](../06-testing/TEST_PLAN.md).
