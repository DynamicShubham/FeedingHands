# Coding Agent Rules

## Every task
1. Read [AGENTS.md](../../AGENTS.md) and [CONTEXT.md](CONTEXT.md), then the relevant spec.
2. Inspect the existing code, migrations and tests before editing. Search for an existing helper before writing one.
3. State any doc/code mismatch before changing behaviour.
4. Make the smallest coherent change and follow established conventions.
5. Add tests, run them, and report the real result, including failures and tests not run.
6. Update the docs listed below in the same change.

## Never
- Expose or commit secrets, or prefix a secret with `NEXT_PUBLIC_`.
- Bypass authorization or disable RLS to make something work.
- Trust a role, user ID, quantity available or status sent by the client.
- Use the secret key where the user's session would do.
- Edit an applied migration; add a new one.
- Weaken or delete a test to get a pass.
- Add a dependency without a clear need; check it is maintained and pinned by the lockfile.
- Claim untested work is complete.

## Database changes
Migration file, RLS policy and grants, pgTAP or integration test, then [DATABASE_DESIGN.md](../03-architecture/DATABASE_DESIGN.md). Every new table has RLS enabled in the same migration.

## Documentation update map
| Change | Update |
|---|---|
| Endpoint | [API](../04-technical/API_SPECIFICATION.md), [test cases](../06-testing/TEST_CASES.md) |
| Schema | [Database](../03-architecture/DATABASE_DESIGN.md) |
| State or business rule | [LLD](../04-technical/LLD.md), [PRD](../01-product/PRD.md) |
| Env variable | `.env.example`, [ENVIRONMENT](../04-technical/ENVIRONMENT.md) |
| Architecture choice | New ADR, [DECISIONS](DECISIONS.md) |
| Anything shipped | [TASKS](TASKS.md), [CONTEXT](CONTEXT.md) |

## Ask a human first
Destructive data operations, production deploys, changing a security control, granting admin, or resolving an open question in [DECISIONS.md](DECISIONS.md).
