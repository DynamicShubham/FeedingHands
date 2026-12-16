# Decision Log

"Proposed" means not approved by the team.

| ID | Date | Decision | Reason | Alternatives | Impact | Status |
|---|---|---|---|---|---|---|
| D-001 | 2026-12-16 | Modular Next.js monolith | Speed | Microservices | [ADR-001](../03-architecture/ADR/ADR-001-initial-architecture.md) | Proposed |
| D-002 | 2026-12-16 | Supabase DB and Auth, RLS | Transactions, managed auth | Firebase | ADR-001 | Proposed |
| D-003 | 2026-12-16 | AI extracts only; donor confirms | Safety | Auto-publish | ADR-001, [Agent spec](AGENT_SPEC.md) | Proposed |
| D-004 | 2026-12-16 | Hashed random single-use token | Replay resistance | Signed JWT | ADR-001 | Proposed |
| D-005 | 2026-12-16 | Reserve in a database function | No overselling | App-level check | ADR-001 | Proposed |
| D-006 | 2026-12-16 | Google Maps with pin confirmation | Accuracy | OpenStreetMap | ADR-001 | Proposed |
| D-007 | 2026-12-16 | Lower-case stored states; `full → active` on cancel | Consistency | Blueprint casing only | [LLD](../04-technical/LLD.md) | Proposed |
| D-008 | 2026-12-16 | Scan sets `pickup_pending`; both confirm for `collected` | Scan is not proof | Scan completes | LLD | Proposed |
| D-009 | 2026-12-16 | Publishable/secret Supabase keys | Legacy keys being deprecated | anon/service_role | `.env.example` | Proposed |
| D-010 | 2026-12-16 | Exact location after reservation | Privacy | Show to all claimers | API, database view | Proposed |

## Open questions
| ID | Question | Working assumption |
|---|---|---|
| OPEN-01 | Is receipt confirmation required in the MVP? What if it never comes? | Required; unresolved claims stay pending for admin |
| OPEN-02 | May claimers see exact location before reserving? | No |
| OPEN-03 | Who is eligible to publish and reserve? | `contact_verified` |
| OPEN-04 | Maximum portions or open claims per claimer? | Undecided |
| OPEN-05 | How are accounts suspended? | Not designed |
| OPEN-06 | Which OpenAI model? | Undecided |
| OPEN-07 | Retention periods and legal duties | Needs review |
| OPEN-08 | Short numeric fallback code instead of pasting the payload? | Paste only; a short code needs attempt limits |
