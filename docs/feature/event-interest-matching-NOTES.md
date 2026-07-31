# Event interest matching — handoff notes for the operator side

## What's already done (beneficiary side)

- `migration_event_category.sql` — adds `events.category TEXT`, additive, safe to run against the live DB.
- `backend/models/beneficiary/events.model.js` (`getEvents`, `getEventsFiltered`) — selects `e.category` and sorts a beneficiary's event list so events whose `category` matches one of their `interests`/`activity_tags` appear first, then falls back to the existing ordering (`end_ts`, or title-match relevance when searching).

## What's needed on the operator side

Category is currently write-only from the beneficiary's perspective — nothing sets it yet. For matching to actually do anything, the operator event-creation/edit form needs to collect it.

**Value set** (single value per event, dropdown — not multi-select): reuse the exact same 7 tags beneficiaries pick from during onboarding, so the two sides match without translation:

```
computer_literacy, language_literacy, financial_literacy,
sports_fitness, health_wellness, social_activities, arts_creativity
```

(Human-readable labels used in onboarding: Computer Literacy / Language Literacy / Financial Literacy / Sports & Fitness / Health & Wellness / Social Activities / Arts & Creativity — see `frontend/src/components/Modal/Onboarding.vue`'s `courseTracks`/`activityTags` arrays for the exact label strings if you want to mirror them.)

**Files to touch:**

- `frontend/src/components/Modal/NewEventForm.vue` — add a `category` dropdown to the form (there's already a dead `form.tag` / `getClubCBD()` / `<CBD v-if="form.tag">` remnant around lines 200, 298, 616-622 from an old removed `cbd` concept on `operators` — worth cleaning that up while you're in there, or at minimum not confusing it with the new `category` field). Add `payload.append('category', form.category)` next to the other `FormData` appends (~line 517-525).
- `backend/models/operator/events.model.js`:
  - `insertEvent` (~line 41-59): destructure `category` from `event`, add to the `INSERT INTO events (...)` column list and `VALUES`.
  - `updateEvent`'s `allowUpdateFields` (~line 69-79): add `"category"`.
- `backend/controllers/operator/events.controller.js` — no change needed, `req.body` already passes through untouched to the model.

No backend controller/route changes needed beyond that — the plumbing already forwards arbitrary body fields.
