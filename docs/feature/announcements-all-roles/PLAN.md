# Announcements Across All Roles — Plan

Supersedes `docs/feature/beneficiary-announcement-reads/`, which scoped the
same problem to beneficiaries only. The team asked for all three roles, so
the audience model has to change rather than being worked around.

## Idea

Announcements exist but only half work:

- **Beneficiaries** can read them, with audience targeting (`all` /
  `following` / `participants`).
- **Volunteers** have nothing at all — no route, no model, no page, no nav
  entry. They are the people who most need day-of logistics ("venue moved",
  "bring a hat"), and the platform currently cannot tell them anything.
- **Operators** can post/edit/delete, but get no feedback: no recipient
  count before sending, no read count after.
- **Nobody** has any sense of *new* — no unread state anywhere, so an
  announcement is only seen if someone happens to open the page.

`following` is also now dead vocabulary: the follow feature was removed
from the beneficiary UI, so any announcement targeted at followers is
unreachable.

Traces to pain point #1 in the root `CLAUDE.md`: *"Communication between
different events interleave. It's harder to track which event thread has
been responded to / handled and which is pending."* Right now an organiser
has no idea who a message reached or whether anyone read it — which is
exactly the visibility gap that keeps the coordination load in WhatsApp.

## Plan

### Stage 1 — Foundation (this PR)
The load-bearing work. Everything else depends on the audience model, so it
goes first and lands as one coherent change.

- Replace the audience vocabulary:
  `all_beneficiaries` | `all_volunteers` | `event_participants` |
  `event_volunteers` | `everyone`.
  Migrate existing rows (`all` -> `all_beneficiaries`,
  `participants` -> `event_participants`, `following` -> `all_beneficiaries`
  since followers no longer exist).
- `announcement_reads` table, keyed by (recipient_role, recipient_id,
  announcement_id) so one table serves all three roles.
- Beneficiary: unread count endpoint, mark-read endpoint, `is_read` on the
  list queries, nav badge, "New" markers.
- Standing welcome announcement (`all_beneficiaries`), unread by default
  for every new signup — no per-recipient targeting needed.

### Stage 2 — Volunteers
- Volunteer announcements model/controller/routes, targeting via
  `volunteer_assignments` for `event_volunteers`.
- Volunteer announcements page + nav entry + unread badge (reuses stage 1).

### Stage 3 — Operator feedback
- Audience picker showing a live recipient count before sending.
- Auto-announce on publish, with an opt-out checkbox (never silent).
- Sent-announcements view with reach and read counts.

Each stage is independently useful, so if time runs out the product is
still coherent at whatever stage we stop.

## Open questions

- `announcement_type_enum` already contains `new_event`, which stage 3's
  auto-announce should use. No enum change needed.
- `title` is `VARCHAR(30)` and event titles are `VARCHAR(40)`, so
  auto-generated titles must be truncated or the insert throws at runtime.
- The unused `broadcast_log` table is the natural home if outbound
  email/WhatsApp is ever built. Deliberately out of scope: it needs a paid
  provider, and Twilio was already rejected on cost in the root CLAUDE.md.
- Cross-team: stage 2 touches the volunteer role and stage 3 touches the
  operator role. Team has agreed to this; worth re-confirming before each
  stage lands rather than assuming.
