# Event Publish Workflow — Spec

## Scope

**In:**
- `events.is_published` boolean + `events.published_at` timestamp.
- Operator endpoints to publish / unpublish an event.
- Beneficiary-facing read paths (feed, filtered search, calendar, single-event lookup,
  sign-up) only see/act on published events.
- Operator UI: Publish button, Recruiting/Published badge.

**Out:**
- No change to volunteer-facing visibility or sign-up — volunteers see and can sign up for
  an event in either state, per the product decision that volunteer recruitment happens
  during the staffing phase, before public announcement.
- No true private-draft state (organizer-only, invisible to volunteers too), and no
  cancelled/closed states. See PLAN.md's "Naming" section for the 2-state vs. 4-state
  discussion — deliberately kept to 2 states for this pass.
- No scheduled/auto-publish (e.g. "publish at start_ts - 7 days"). Manual button only.
- No notification/broadcast-on-publish. (Could layer on later via the existing
  announcements/broadcast log, but not part of this change.)

## Data model

`events` table:
- `is_published BOOLEAN NOT NULL DEFAULT false` — new events start in the recruiting state.
- `published_at TIMESTAMP WITH TIME ZONE NULL` — set when first published; cleared on
  unpublish.

Migration (`migration_event_publish_workflow.sql`):
1. `ALTER TABLE events ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT false;`
2. `ALTER TABLE events ADD COLUMN published_at TIMESTAMPTZ NULL;`
3. Backfill existing rows: `UPDATE events SET is_published = true, published_at = created_at;`
   — every event that already existed before this migration is treated as already
   published, since beneficiaries may already be registered/favourited against it.

No RLS changes — table already goes through the existing operator/beneficiary/volunteer
route-level auth checks, not RLS, at this point in the migration.

## API / interface

Operator (`backend/routes/operator/events.route.js`):
- `PATCH /operator/events/:id/publish` — sets `is_published = true`, `published_at = NOW()`.
  Ownership-checked the same way as `updateEvent`/`deleteEvent` (403 if not your event, 404
  if it doesn't exist). No-op-safe: publishing an already-published event just refreshes
  `published_at`.
- `PATCH /operator/events/:id/unpublish` — sets `is_published = false`, `published_at = NULL`.
  Same ownership check.

Beneficiary (`backend/models/beneficiary/events.model.js`):
- `getEvents`, `getEventsFiltered`, `getEventCalendarByMonth` — add
  `AND e.is_published = true` to their WHERE clauses.
- `getEventByID` — same filter, so a direct link to a recruiting-only event's detail page
  404s instead of leaking it.
- `signUpEvent` — checks `is_published` before inserting a registration; throws
  `HttpError(403, "This event is not open for sign-up yet")` if not yet published. This is
  defense-in-depth: the UI won't offer sign-up for an event a beneficiary can't even see,
  but the API shouldn't trust that alone.

Volunteer (`backend/models/volunteer/opportunities.model.js`): unchanged. `listOpportunities`
and `signUp` keep working against recruiting and published events alike.

## UI

Operator — `frontend/src/pages/Operator/Events.vue` (event detail page):
- New "Publish" button next to Edit/Delete, shown while the selected event is still
  recruiting. Disabled while a publish request is in flight, same loading-state pattern as
  the existing delete-event flow.
- Once published, the button becomes a smaller secondary "Unpublish" action rather than
  disappearing — keeps the escape hatch visible instead of hidden.
- `frontend/src/components/Card/ClubSummaryCard.vue` — Recruiting/Published status dot +
  label in the header row, plus a faint (8%) grey scrim over the whole card while
  recruiting that fades out on publish, both animated over 700ms.
- `frontend/src/components/Modal/NewEventForm.vue` — create/edit form's live preview panel
  carries the same dot/label so operators aren't misled into thinking the "Sign up for the
  event" button shown there is already live for beneficiaries.

Beneficiary: no new UI needed — recruiting-only events simply don't appear in any
beneficiary-facing list/calendar/detail view, since the backend excludes them.

Volunteer: no UI change — opportunities list is unaffected.

## AI behavior

Not applicable — this feature doesn't touch AI task generation or any AI-authored content.
