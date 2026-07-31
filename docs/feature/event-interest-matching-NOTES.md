# Event interest matching — resolved

## Status: done, both sides

Originally written as a handoff doc asking for a `category` dropdown on
the operator side. Superseded during the multi-PR merge into `main`: a
separate PR (operator logistics board) had, in parallel, added its own
`events.category` column — a 3-value operational taxonomy
(`distribution`/`wellness`/`skill_enhancement`) driving the AI
task-generation playbook, unrelated to beneficiary interest matching.
Reusing that column for this feature would have meant one event couldn't
be both "a skill-enhancement workshop" (operator's sense) and "about
computer literacy" (beneficiary's sense) at the same time.

Resolution: this feature got its own column, `events.interest_tags
TEXT[]` (0+ tags, not a single value — see
`migration_event_interest_tags.sql`), instead of `category`.

## What's implemented

- `migration_event_interest_tags.sql` — adds `events.interest_tags TEXT[]`, additive, safe to run against the live DB.
- `backend/models/beneficiary/events.model.js` (`getEvents`, `getEventsFiltered`) — selects `e.interest_tags` and sorts a beneficiary's event list so events whose `interest_tags` overlap their `interests`/`activity_tags` appear first (Postgres `&&` array-overlap), then falls back to the existing ordering. `getEventsFiltered` also accepts an `interestTags` filter (array overlap).
- `backend/controllers/beneficiary/events.controller.js` — validates the `interestTags` query param against the 7-value vocabulary.
- `backend/models/operator/events.model.js` (`insertEvent`, `updateEvent`) — `interest_tags` is a normal array field (same pattern as `skills_needed`/`languages_needed`), no controller changes needed since `req.body` already passes through untouched.
- `frontend/src/components/Modal/NewEventForm.vue` — an "Interest Tags" checkbox multi-select, next to (and visually distinct from) the operator's "Event Category" dropdown.
- `frontend/src/pages/Beneficiary/Home.vue` / `EventCalendar.vue` — filter UI relabeled "Filter by Interests", sends `interestTags` query params.

**Value set** (0+ per event): reuse the exact same 7 tags beneficiaries pick from during onboarding, so the two sides match without translation:

```
computer_literacy, language_literacy, financial_literacy,
sports_fitness, health_wellness, social_activities, arts_creativity
```

See `frontend/src/constants/interests.js` for the canonical value/label list, shared by onboarding, the event form, and the filter UI.
