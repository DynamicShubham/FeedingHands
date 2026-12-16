# Security

No controls are implemented and no audit has been done. This is the required design. No application is completely secure.

## Threats and controls
| Threat | Control | Remaining risk |
|---|---|---|
| Account abuse, fake donors | Email verification, organisation review, reports | Email proves little |
| Broken authentication | Supabase Auth, HttpOnly cookies where supported, generic errors, auth rate limits | Weak or reused passwords |
| Privilege escalation | Role from database; signup trigger excludes admin; no client role updates | Misconfigured grants |
| Broken authorization (IDOR) | Ownership check in server and RLS | Untested policy |
| RLS bypass | Secret key only where unavoidable; `security definer` functions check `auth.uid()`, set `search_path`, restrict `execute` | Function bugs |
| SQL injection | Query builder, parameterised functions | Dynamic SQL if added |
| XSS | React escaping, no `dangerouslySetInnerHTML`, Content Security Policy | Third-party scripts |
| CSRF | SameSite cookies plus `Origin` check on mutations | Misconfiguration |
| Bad input | Zod, size limits, database constraints | Plausible but false data |
| API abuse and cost | Shared-store rate limits, AI quota and budget alert | Distributed abuse |
| Secret leakage | Env vars, `server-only`, secret scanning, rotation | Human error |
| Prompt injection | Donor text as data, no model tools, strict schema, human confirmation | Misleading field values |
| Privacy | Exact location only to claim holders; minimal fields | Claim made only to learn a location |
| Food safety misinformation | Donor-confirmed expiry and allergens; clear labels | Donor may be wrong |

## Authentication and roles
Roles: donor, claimer, admin. Admins are granted manually by a database operator, with an audit note; require MFA for admins (proposed). Verification levels and meaning: unverified, contact_verified, organisation_reviewed, trusted_history (criteria TBD). Display the level truthfully.

## QR pickup credential
1. Backend generates 32 cryptographically random bytes. AI is never involved.
2. Bound to one claim; only the SHA-256 hash is stored.
3. Valid 30 minutes, never past the collection deadline; one live token per claim.
4. Verification checks token, claim state, listing state, cutoffs and that the caller owns the listing.
5. Consumption is a conditional update in the same transaction, so simultaneous scans cannot both succeed.
6. QR contains claim UUID and token only: no personal data or secrets.
7. A scan moves to `pickup_pending`; handover and receipt are confirmed separately.

Residual: a copied QR can be presented by someone else before use. The donor sees the claimer's name and quantity and must check.

## Secrets and environment
Never prefix secrets with `NEXT_PUBLIC_`. The publishable key and browser Maps key are public by design and rely on RLS and key restrictions. Rotate on suspected exposure.

## Data privacy
Collect the minimum; no identity documents in the MVP. Retention is in [Database](../03-architecture/DATABASE_DESIGN.md#retention-and-privacy). Legal obligations (India's data protection law) need review before real users.

## Audit, logging, errors
Audit: verification decisions, publish, cancel, reserve, token issue and verify (success and failure), confirmations, role changes. Append-only. Logs carry request IDs and never tokens, keys, cookies or full donor messages. Clients get safe messages only.

## Uploads
None in the MVP. If added: private bucket, type and size limits, malware consideration, signed URLs.

## Dependencies, backup, recovery
Commit the lockfile, run `npm audit` in CI, pin versions. Backup and point-in-time options depend on the Supabase plan (**TBD**); test a restore before a pilot. Incident steps: rotate keys, revoke sessions and tokens, preserve logs, notify affected users as required.
