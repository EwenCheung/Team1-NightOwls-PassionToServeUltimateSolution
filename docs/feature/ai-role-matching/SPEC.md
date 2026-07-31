# AI Role-Match Score — Spec

## Scope

**In:**
- Rule-based 0–100 match score (skills/languages/availability overlap) between a volunteer and an event.
- Optional `skills_needed`/`languages_needed` on events, settable by the operator.
- Match badge on the Volunteer opportunities list, sorted best-first.
- Ranked "In charge" dropdown + one AI-generated blurb for the top pick on the operator Kanban board.

**Out (explicitly, so it doesn't get re-litigated):**
- No task-level requirements — matching is computed against the *event's* requirements, not per-`event_task`. `event_tasks.title` is free text; adding structured per-task requirements is a possible fast-follow, not built now.
- No blurb generation for every volunteer in a list — only the single top-ranked candidate per request, to keep cost/latency bounded.
- No operator override of the score itself; the operator can still assign anyone regardless of rank — this is a ranking aid, not a gate.
- No caching/persistence of scores or blurbs — computed fresh per request. Fine at current data volume; would need caching if volunteer/event counts grow significantly.

## Data model

`events` (migration `add_event_role_requirements`, applied to project `kyvhmefewirciqfaytjd`):
```sql
ALTER TABLE public.events
  ADD COLUMN skills_needed TEXT[],
  ADD COLUMN languages_needed TEXT[];
```
Both nullable; `NULL`/empty = open to anyone (treated as a perfect-score factor, not a penalty).

No new tables. Reads existing `volunteers.skills` / `.languages` / `.availability` (JSONB, keyed `{day}_{morning|afternoon|evening}`).

## API / interface

- `backend/utils/matching.js`
  - `computeMatchScore(volunteer, event) -> number` (0–100)
  - `rankByMatch(volunteers[], event) -> volunteers[]` sorted desc, each with `match_score`
- `backend/utils/matchBlurb.js`
  - `getMatchBlurb({ volunteer, event }) -> Promise<string|null>`
- `GET /volunteer/opportunities` — each event in the response now includes `match_score` (relative to the logged-in volunteer).
- `GET /operator/volunteer-assignments/:eventId` — response is now sorted by `match_score` desc; the first element additionally carries `ai_blurb` (string or `null`).
- `POST /operator/events/create`, `PATCH /operator/events/:id` — accept new fields `max_volunteers` (int), `skills_needed` / `languages_needed` (JSON-stringified string arrays in the multipart body).

## UI

- **`frontend/src/pages/Volunteer/OpportunityBrowser.vue`** — `✨ NN% match` badge per event card (green ≥70, yellow ≥40, grey below), list sorted by score desc. Loading/error/empty states unchanged from before.
- **`frontend/src/components/Kanban/TaskCard.vue`** — "In charge" `<select>` options show `Name — ✨ NN% match`, sorted best-first. When a task `needs_help` and is unassigned, a purple note below the dropdown shows the AI top pick + blurb (if the blurb call succeeded; if not, just the score — no error shown, it degrades silently since this is a suggestion, not a required field).
- **`frontend/src/components/Modal/NewEventForm.vue`** — new "Volunteers Needed" number field; when > 0, reveals "Skills Needed" / "Languages Needed" tag inputs (same UX pattern as the volunteer profile's skill/language tags). All optional.

## AI behavior

- **Inputs:** volunteer's `skills`/`languages` (arrays) + event's `skills_needed`/`languages_needed` + the numeric match score, for the blurb prompt.
- **Outputs:** a single sentence, capped at ~20 words via `max_tokens: 60`.
- **Fallback:** any failure (no `OPENAI_API_KEY`, network error, non-200, >6s) → `ai_blurb: null`. The score itself never depends on the LLM call — it's computed independently and always present.
- **Human confirmation:** the blurb and ranking are suggestions only. Assigning a volunteer to a task, or a volunteer signing up for an event, still requires the existing explicit user action (dropdown selection / Sign Up button) — nothing here auto-executes.
- **Labeling:** both the match badge and the blurb are visibly marked with a ✨ "AI" cue in the UI per `CLAUDE.md`'s AI-content labeling convention.
