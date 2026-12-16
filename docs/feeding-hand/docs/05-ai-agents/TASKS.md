# Task Tracker

Owners follow the blueprint's three-person split: P1 frontend, P2 backend/database, P3 AI/integrations. Names are TBD.

## Completed
| ID | Task | Pri | Deps | Owner | Acceptance | Status |
|---|---|---|---|---|---|---|
| T-000 | Initial documentation set | P0 | - | - | Files present, links and diagrams checked | Done |

## In progress
None.

## Planned
| ID | Task | Pri | Deps | Owner | Acceptance | Status |
|---|---|---|---|---|---|---|
| T-001 | Scaffold app and tooling | P0 | - | P1 | Build and test scripts run | Planned |
| T-002 | Migrations, constraints, RLS | P0 | T-001 | P2 | Database tests pass | Planned |
| T-003 | Auth, roles, guards | P0 | T-002 | P2 | TC-001 to TC-004 | Planned |
| T-004 | Role UI shells | P0 | T-001 | P1 | Three roles routed | Planned |
| T-005 | AI extraction and manual form | P0 | T-003 | P3 | TC-005 to TC-008 | Planned |
| T-006 | Listing review, pin, publish | P0 | T-005 | P3, P1 | TC-009 to TC-012 | Planned |
| T-007 | Feed and atomic reservation | P0 | T-006 | P2, P1 | TC-013 to TC-015 | Planned |
| T-008 | QR issue and verify | P0 | T-007 | P3 | TC-016 to TC-020 | Planned |
| T-009 | Confirmations | P0 | T-008 | P2 | TC-021 to TC-023 | Planned |
| T-010 | Dashboards | P1 | T-009 | P1 | TC-024 | Planned |
| T-011 | Admin verification, audit | P1 | T-003 | P2 | TC-025, TC-029 | Planned |
| T-012 | Deploy, seed, rehearse | P0 | T-009 | All | [Demo](../06-testing/DEMO_SCENARIOS.md) runs | Planned |

## Blocked
| ID | Task | Pri | Deps | Owner | Acceptance | Status |
|---|---|---|---|---|---|---|
| T-013 | Reconcile docs with an existing codebase, if one exists | P0 | Repository access | TBD | Statuses reflect code | Blocked |
| T-014 | Configure provider keys | P0 | Accounts and billing | P3 | Calls succeed | Blocked |

## Future improvements
| ID | Task | Pri | Deps | Owner | Acceptance | Status |
|---|---|---|---|---|---|---|
| T-015 | Cancel, reports, filters if not in MVP | P2 | T-009 | TBD | TC-026 to TC-028 | Future |
| T-016 | Notifications, matching, multilingual | P2 | Pilot | TBD | To be written | Future |
