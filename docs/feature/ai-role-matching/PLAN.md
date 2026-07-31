# AI Role-Match Score — Plan

## Idea

`CLAUDE.md` names this as one of the two main AI selling points on the Volunteer side: "match available volunteers to the roles that need them (interest/skill/language/availability → % match), to get more out of a limited pool." The nonprofit's constraint is scarce volunteers, not missing volunteer-side software — so the goal isn't a new volunteer feature, it's making the existing scarce pool go further by pointing both sides (volunteer choosing an event, operator choosing who to put in charge of a task) at the best-fit match instead of a flat list.

Two surfaces reuse the same scoring logic:
1. **Volunteer browsing opportunities** — each event shows a `% match` badge, sorted best-first.
2. **Operator's Kanban "In charge" dropdown** (`docs/feature/operator-logistics-board/`) — when a task `needs_help`, the operator sees volunteers ranked by fit instead of alphabetically, plus a one-line AI-generated "why this fits" note for the top pick.

## Plan

### Phase 1 — Data model
- Add optional `skills_needed TEXT[]` / `languages_needed TEXT[]` to `events`. Blank = open to anyone, never penalizes volunteers for gaps the operator didn't specify.
- Add `max_volunteers` / skills / languages inputs to the operator's event create/edit form (`NewEventForm.vue`) — previously `max_volunteers` had no UI at all, meaning no event could actually be found via the volunteer opportunities list.

### Phase 2 — Scoring engine (rule-based, deterministic)
- `backend/utils/matching.js`: weighted overlap of skills (45%), languages (25%), availability-slot overlap (30%) → 0–100 integer. Availability is derived by bucketing the event's `start_ts` into the same day/time-slot keys the volunteer profile already uses (`mon_morning`, etc.).
- No external call, no cost, always returns — this is the score every UI surface reads.

### Phase 3 — LLM blurb (best-effort, additive)
- `backend/utils/matchBlurb.js`: one OpenAI call (`gpt-4o-mini`) that turns the score + profile into a short "why this volunteer fits" sentence.
- Only ever generated for the single top-ranked candidate per request (not per volunteer in a list) to bound cost/latency.
- Hard 6s timeout, returns `null` on any failure (missing key, network error, bad response) — callers render without it, nothing breaks.

### Phase 4 — Wire into both surfaces
- `backend/models/volunteer/opportunities.model.js` — attach `match_score` per event for the requesting volunteer.
- `backend/models/operator/volunteer_assignments.model.js` `listForEvent` — rank volunteers by `match_score`, attach `ai_blurb` to the top pick only. This is the same endpoint the Kanban board already calls for the "In charge" dropdown.

## Open questions

- Availability matching only checks the event's *start* slot, not its full duration — fine for single-session events (which is everything in this dataset today), would need revisiting for multi-day events.
- `opportunities.model.js` is Yan Yee's file per `CLAUDE.md` ("Volunteer role end to end"). This PLAN only adds a read-only `match_score` field to the existing response — flagged here, not silently done, per the same convention used for the earlier auto-confirm signup change.
