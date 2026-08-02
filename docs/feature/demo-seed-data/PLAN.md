# Demo seed data — PLAN

## The problem

The `team1` Supabase project currently holds ~5 months of *development* data, not
demo data. Auditing it directly (live schema + row counts, 2 Aug 2026):

| Table | Rows | State |
|---|---|---|
| `events` | 57 | 26 with `category = NULL`, 2 with `category = ''`, titles like `test`, `test2`, `ksjksjksjks`, `QA Kanban Test Event`, `[Demo] Skills Workshop 4`, `publish / unpublish` |
| `event_tasks` | 130 | only 13 events have a board at all; 109/130 still `todo` |
| `operators` | 6 | 4 are teammates' personal gmail accounts, 1 is `dev@example.com` |
| `volunteers` | 11 | 5 are teammates, 3 are `alice/ben/chandra@example.com`, 2 are `@example.invalid` |
| `beneficiaries` | 8 | 4 teammates, 3 `@example.invalid`, 1 dev row |
| `registrations` | 18 | across 57 events — most events have zero signups |
| `volunteer_assignments` | 36 | 19 of them belong to one volunteer (`volunteer_id = 4`) |
| `forms` | 17 | 5 of them are literally titled `assign hours volunteers` |
| `follows` / `task_interests` / `operator_calendar` | 0 | three whole features render empty |

Every screen that aggregates — operator dashboard, people management, the Kanban
board, volunteer opportunity match scores, the public blog index — is showing a
half-populated dev database. For a hackathon demo that has to read as *"a
nonprofit has been running this for months"*, that's the single largest
credibility gap, and it isn't fixable by adding a few rows on top: the existing
junk rows would still be interleaved with the good ones.

## What we're building

One reproducible seed that **replaces** the entire transactional dataset:

1. **`backend/scripts/seed_auth_users.mjs`** — creates the 25 Supabase Auth users
   (3 operators, 10 volunteers, 12 participants), all with password `Abcd@1234`.
2. **`seed_demo_full.sql`** — wipes the transactional tables and inserts ~7
   months of coherent history with explicit primary keys. Dates stay relative
   to the Sunday on or before each run, so the dataset does not go stale.

The full data inventory — every persona, every event, every table's target row
count and shape — is in [SPEC.md](SPEC.md). This file covers *why* and *how it
runs*.

## Principles this seed follows

**Time-relative, not hardcoded.** Every timestamp is an offset in weeks from
the current Singapore Sunday, built through temporary SQL helper functions. A demo three weeks from now
still shows upcoming events, and the past still looks like the past. Offsets for
the recurring Sunday backbone are multiples of 7 so the volunteer badge engine's
ISO-week streak math stays intact whenever it's run.

**Singapore wall-clock, always.** `migration_fix_seed_event_timezone.sql` exists
because the last seed wrote `19:00` into a `timestamptz` while the Supabase
server runs UTC, and a 7pm class displayed as 3am. Every timestamp in this seed is
built as `(date + time) AT TIME ZONE 'Asia/Singapore'`.

**Explicit IDs, then `setval`.** Real primary keys are written out so the file is
re-runnable and cross-references (`hero_photo_id`, `response_id`,
`assigned_volunteer_id`) can be stated directly instead of chased through
`RETURNING`. Every sequence is reset at the end so the app's own inserts don't
collide.

**Content is preserved, transactions are replaced.** `courses`, `course_tracks`,
`course_notes`, `course_notes_translations`, `course_quizzes`,
`badge_definitions` and `ai_settings` are *not* wiped. Those are authored content
and AI output that cost real money and time to generate — the 15 courses, 5
teaching personas, and generated notes/quizzes/translations survive untouched.

**Counters are recomputed, not typed.** `events.num_signups` / `num_volunteers`
have no DB trigger — they're maintained in application code. The seed sets them
with a final `UPDATE ... FROM (SELECT count(*) ...)` so they can never drift from
the rows actually inserted.

## Three things the audit turned up that constrain the plan

**1. The dev-auth bypass depends on three specific IDs.**
`backend/helpers/requireAuth.js` hardcodes `operator_id: 0`, `beneficiary_id: 0`,
`volunteer_id: 4` for `AUTH_DISABLED=true`. Deleting those rows breaks every
teammate's local dev environment with a foreign-key error. So the seed
deliberately assigns three of its personas to those exact IDs:

| Dev role | ID | Seed persona |
|---|---|---|
| operator | 0 | Vivian Ng (`vivian_operator1@gmail.com`) |
| volunteer | 4 | Alice Tan (`volunteer1@gmail.com`) |
| beneficiary | 0 | Aminul Islam (`participant1@gmail.com`) |

Bonus: local dev with auth disabled now lands on a persona with real history
instead of an empty one.

**2. Roles are linked by email, not by `user_id`.**
There is no FK from `auth.users` to `operators`/`volunteers`/`beneficiaries`.
`auth.controller.js` takes the role the user picked on the login screen and
upserts into that table **by email**. Two consequences: (a) the app-table row and
the auth user must carry the exact same email string, and (b) if someone logs in
as the "wrong" role, the app happily creates an empty row for them in that other
table. That's existing behaviour, not something the seed changes — but it means
one email can only be one persona in the demo, and demo drivers should stick to
the role the persona is seeded for.

**3. Volunteer badges are derived, not stored-first.**
`backend/models/volunteer/badges.model.js` computes badges from completed
assignments and certificate hours on read, then persists them. So the seed does
**not** need to write `volunteer_badges` — seeding the underlying shifts and hours
is enough, and badges appear the first time the page is opened. Getting the
history *shape* right is what matters: streaks need consecutive ISO weeks,
`welcome_back` needs a gap, `jack_of_all_trades` needs distinct roles.

## Phases

**Phase 1 — Auth users.** Run `backend/scripts/seed_auth_users.mjs`. Idempotent: skips
emails that already exist. Uses `supabase.auth.admin.createUser` rather than
inserting into `auth.users` directly, because the admin API also writes the
`auth.identities` row that email+password login requires.

**Phase 2 — Wipe + insert.** Run `seed_demo_full.sql` as one transaction.
It truncates an explicit list of transactional tables without `CASCADE`, deletes
operators so preserved `ON DELETE SET NULL` references remain intact, inserts in
FK order, runs `setval`, and recomputes counters.

**Phase 3 — Verify.** A short checklist per role, driven through Playwright
(per CLAUDE.md, testing mode to be chosen before the pass). The pages that most
need eyeballing are the ones that aggregate: operator dashboard, people
management, one Kanban board, volunteer opportunities (match % must show a
*spread*, not all-100%), volunteer hours/badges, beneficiary course progress,
public blog index.

## Decisions applied

**A. The team's own logins.** Four real accounts existed in `auth.users`
(`bryantan65@`, `tan.michelletingyee@`, `beboakie@`, `yiwencheung@`). The plan
**keeps** them in `auth.users` but removes their app-table rows along with
everything else. Logging in afterwards silently re-creates an empty row — harmless,
but it puts an empty operator/volunteer in the demo dataset. Alternatives: delete
them from auth too (locks the team out until re-signup), or map each teammate's
email onto a seeded persona. Defaulting to *keep the login, drop the app row*, and
demo only from the seeded accounts. This is the implemented behaviour.

**B. Old seed files.** `seed_demo_events.sql`, `seed_demo_badges.sql`, and
`seed_giftk_demo.sql` targeted the same tables with incompatible hardcoded IDs.
They were removed because `seed_demo_full.sql` supersedes them.

## Out of scope

- Storage bucket contents. The seed reuses the four `CTG_Pic*.jpg` files already
  public in the `uploads` bucket for posters and event photos. No new uploads.
- Regenerating AI content. Existing `course_notes` / `course_quizzes` /
  `course_notes_translations` are kept as-is; the seed writes no new AI output.
- MongoDB. Nothing in the current feature set reads it.
