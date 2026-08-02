# Demo seed data — IMPLEMENTED

Implemented and loaded into the live Supabase project on 2 August 2026.

## Delivered

- `backend/scripts/seed_auth_users.mjs` creates the 25 confirmed demo Auth users
  and safely skips accounts that already exist.
- `backend/scripts/run_sql.mjs` runs the multi-statement seed through the direct
  Postgres connection as one transaction.
- `seed_demo_full.sql` replaces transactional data while preserving courses,
  course tracks, AI-generated learning content, badge definitions, and AI settings.
- The seed is time-relative, Singapore-timezone aware, re-runnable, resets all
  affected identity sequences, and recomputes event counters from source rows.
- Superseded, mutually incompatible demo seeds were removed.

## Loaded dataset

| Area | Rows |
|---|---:|
| Auth demo accounts | 25 |
| Operators | 3 |
| Volunteers | 50 |
| Beneficiaries | 172 |
| Events | 37 |
| Event tasks | 162 |
| Registrations | 1,577 |
| Volunteer assignments | 341 |
| Volunteer hour certificates | 273 |
| Beneficiary certificates | 211 |
| Announcements / reads | 14 / 733 |
| Forms / fields / submissions | 5 / 14 / 178 |
| Photos / blogs | 16 / 4 |

The 37 events comprise 26 completed, 9 published upcoming, and 2 drafts. Their
dates span 25 weeks before through 12 weeks after the Sunday anchor for each run.

## Verification performed

- Re-ran the complete SQL seed successfully, proving it is repeatable.
- Confirmed all 25 Auth accounts exist.
- Successfully signed in with the documented password as one operator, one
  volunteer, and one participant.
- Confirmed zero events exceed signup or volunteer capacity.
- Confirmed stored signup and volunteer counters match their source rows.
- Confirmed required dev-bypass rows remain at operator `0`, volunteer `4`, and
  beneficiary `0`.
- Confirmed identity sequences match the maximum seeded IDs.
- Confirmed 15 courses, 5 tracks, 27 badge definitions, and the organisation AI
  settings were preserved.

## Run again

From `backend/`:

```bash
node scripts/seed_auth_users.mjs
node scripts/run_sql.mjs ../seed_demo_full.sql
```

All demo accounts use password `Abcd@1234`.

## Recovery

A pre-seed JSON backup of every public table and the Auth-user metadata was
created before the wipe at:

`/private/tmp/claude-501/-Users-ewencheung-Documents-GitHub-code-to-give-team1/f65285c2-d290-40b3-ad22-4bae3f23567d/scratchpad/pre_seed_backup.json`

That path is temporary and should be copied to durable storage if rollback may
be needed later.
