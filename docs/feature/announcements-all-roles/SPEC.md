# Announcements Across All Roles — Spec

## Correction: the "audience case mismatch" was not a live bug

An earlier commit in this feature
(`fix(announcements): operator announcements never reached beneficiaries`)
claimed operator-created announcements were invisible to beneficiaries,
because the form's audience options are capitalised ('All' /
'Participants' / 'Following') while every reader query matched lowercase.

**That claim was wrong.** `AnnouncementForm.vue` has called
`audience.value.toLowerCase()` on submit since the initial commit, so the
values reaching the database were already lowercase and did match. The
mistake came from grepping only the backend for normalisation and
concluding none existed anywhere, without checking the client that sends
the value.

Nothing was broken and nothing needed repairing. Recorded here so nobody
reads that commit message later and goes looking for a bug that never
existed.

The related changes still stand on their own merits:
- `normaliseAudience()` is defence-in-depth, not a repair — it keeps the
  vocabulary correct if another client, an older build, or a manual API
  call sends a differently-cased or legacy value.
- The migration's UPDATE was needed regardless, to move existing rows onto
  the new five-value vocabulary that supports volunteers.
- The SQL-injection allowlists in `editAnnouncement` and
  `editCalendarEvent` were genuine and unrelated to this.


Stage 1 (foundation) is specified in full. Stages 2 and 3 are sketched;
they get their own detail once stage 1 lands.

## Scope — Stage 1

**In:**
- New audience vocabulary + migration of existing rows.
- `announcement_reads` table serving all three roles.
- Beneficiary: unread count, mark-read, `is_read` on lists, nav badge,
  "New" markers on unread cards.
- Seeded standing welcome announcement.

**Out:**
- Email / WhatsApp / SMS. Needs a paid provider; Twilio already rejected on
  cost in the root CLAUDE.md. `broadcast_log` is where it would live.
- Push notifications. The PWA could support them, but iOS requires
  install-to-home-screen first, so they can't be the only signal.
- Any change to operator announcement *creation* (stage 3).
- Volunteer announcements (stage 2).

## Data model

### Audience vocabulary (changed)

`announcements.audience` is free-text today. Values become:

| Value | Reaches |
|---|---|
| `everyone` | all beneficiaries + all volunteers |
| `all_beneficiaries` | every beneficiary |
| `all_volunteers` | every volunteer |
| `event_participants` | beneficiaries registered for `event_id` |
| `event_volunteers` | volunteers assigned to `event_id` |
| `event_people` | registered beneficiaries + assigned volunteers for `event_id` |

Kept as TEXT rather than a Postgres enum, matching the existing convention
for `courses.track` and `beneficiaries.interests` (validated in
application code, not the database). An enum would also make future
additions a migration each time.

Migration maps existing rows:
- `all` -> `all_beneficiaries`
- `participants` -> `event_participants`
- `following` -> `all_beneficiaries` (followers no longer exist, so the
  alternative is these announcements becoming unreachable)

### `announcement_reads` (new)

- `announcement_id` INTEGER, FK -> announcements, ON DELETE CASCADE
- `recipient_role` TEXT NOT NULL — `beneficiary` | `volunteer`
- `recipient_id` INTEGER NOT NULL
- `read_at` TIMESTAMPTZ NOT NULL DEFAULT now()
- PRIMARY KEY (announcement_id, recipient_role, recipient_id)
- INDEX on (recipient_role, recipient_id)

One table for all roles rather than one per role: the read semantics are
identical, and a single table means one badge implementation.

No FK on `recipient_id` — it points at either `beneficiaries` or
`volunteers` depending on `recipient_role`, which a single FK can't
express. Trade-off accepted: rows for a deleted user are orphaned rather
than cascaded. Harmless (they're only ever read via a join from a
logged-in user), but noted so nobody assumes referential integrity here.

Absence of a row means unread — no backfill needed, and every existing
announcement correctly reads as "new" the first time someone looks, which
is also what makes the welcome message work.

## API — Stage 1

Under the existing `/beneficiary/announcements` tree:

- `GET /unread-count` -> `{ count }`
  Counts announcements visible to this beneficiary (same audience rules as
  the list queries) with no read row.
- `POST /read` body `{ announcementIds: number[] }` -> `{ ok, marked }`
  Idempotent (`ON CONFLICT DO NOTHING`). Silently ignores ids outside the
  caller's audience, so it can't be used to probe for other people's
  announcements.
- Existing list endpoints gain `is_read` per row via LEFT JOIN.

## UI — Stage 1

**Header (beneficiary only)**
- Count badge on the Announcements nav item when unread > 0.
- Fetched on mount, refreshed after the page marks things read.
- Fails silently — no badge rather than an error, since it's supplementary.

**Announcements page**
- Unread cards get a "New" pill and a tinted background.
- On load, visible announcements are POSTed as read, but the "New" markers
  persist for that visit so the reader can still see what was new.
- Loading / empty / error states unchanged.

## AI behavior

None in stage 1. Stage 3's auto-announce is templated text, not AI-
generated, so the CLAUDE.md "label AI content" convention doesn't apply —
but the opt-out checkbox is still required, since publishing should never
silently broadcast to everyone.

## Stages 2-3 (sketch)

- **Stage 2:** volunteer announcement model/controller/routes targeting via
  `volunteer_assignments`; volunteer page + nav + badge reusing stage 1.
- **Stage 3:** audience picker with live recipient count; auto-announce on
  publish (opt-out checkbox, `new_event` type, title truncated to 30 chars);
  operator sent-view with reach and read counts.
