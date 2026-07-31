# Event Publish Workflow — Plan

## Idea

Today, the instant an operator creates an event it's fully live: both volunteers and
beneficiaries can see it and sign up immediately. That means a half-staffed event (no
volunteers assigned, AI task board not yet drafted, logistics still being worked out) is
already visible to beneficiaries, who could sign up for something that isn't actually
ready to run.

This feature splits event creation from event announcement:

- **Create** → event starts in a **recruiting** state. Operator can do all logistics work
  (Kanban board, AI task generation, staff/volunteer assignment) normally. **Volunteers**
  can already see the event and sign up — they need lead time to be recruited and briefed
  before the event goes public.
- **Publish** → operator hits a Publish button once the event is actually ready. Only then
  can **beneficiaries** see and sign up for it.

Traces back to the general "operations is costly, manpower is limited" thesis in the root
`CLAUDE.md`: it lets an operator build out an event's logistics over time without
prematurely exposing an unready event to the community it serves.

## Plan

One phase, this is a small, well-contained change:

- Add an `is_published` (+ `published_at`) column to `events`. Defaults to `false` so any
  newly created event starts in the recruiting state automatically, with no app-code
  change needed at the insert site.
- Backfill: every event that already exists today gets marked `is_published = true` in the
  same migration, so nothing currently visible to beneficiaries disappears when this ships.
- New operator endpoint to flip an event to published (and back to recruiting, as an escape
  hatch for mistakes).
- Beneficiary-facing queries (event feed, filtered search, calendar, sign-up) gate on
  `is_published = true`. Volunteer-facing queries are untouched — no gating there.
- Operator UI: Publish button + Recruiting/Published badge on the event detail page.

## Naming: why "recruiting," not "draft"

Originally labeled the pre-publish state "Draft," which was flagged (screenshots shared
mid-build, proposing a fuller draft → recruiting → published → cancelled/closed lifecycle)
as confusing: "draft" implies nobody sees it, but volunteers already can. Considered
building that fuller 4-state model, but decided against it for this pass:

- The recruiting/draft split only pulls its weight if some events don't need volunteers at
  all (`max_volunteers = 0`), in which case a true private-draft state would be
  meaningfully different from recruiting. As specified, though, event creation always
  starts volunteer-visible — there's no request for a private-organizer-only stage.
- Neither the extra draft stage nor cancelled/closed trace back to a pain point the
  nonprofit actually named.
- Cost is asymmetric: a status enum instead of a boolean, more UI states, more for an
  already short-staffed team to learn, against a benefit (private pre-recruiting draft,
  formal cancellation-with-history) that isn't a demonstrated need yet.

Landed on keeping the 2-state boolean but renaming the label: the pre-publish state is
**"Recruiting"** everywhere in the UI (badge, button copy, toasts, preview panel), not
"Draft." Same states, states now say what they mean. Cancelled/closed left as a candidate
follow-up feature if a concrete cancellation scenario comes up later — not built here.

## Open questions

- Default for pre-existing events: backfilling them all to `published` (rather than
  leaving them as recruiting-only, requiring manual publish) was the implementer's call,
  not an explicit user confirmation — it's the non-breaking direction, since beneficiaries
  may already be registered/favourited against those events. Flag if that's wrong.
