# Volunteer Profile AI Assist — Plan

## Idea

The AI role-match score (`docs/feature/ai-role-matching/`) is only as good as what a volunteer actually fills into `skills`/`languages` on their profile — and today that's a blank free-text box, so a real volunteer ("I'm a CS student", "I'm a doctor") has to translate their own background into a skills list themselves before matching can help them at all. This closes that gap: a volunteer describes themselves in plain language and AI suggests skills to add, and skills/languages both get a fast preset-list picker instead of pure free typing. Traces to the same CLAUDE.md selling point as ai-role-matching: "match available volunteers to the roles that need them... to get more out of a limited pool" — this is the input side of that pipeline, not a new pipeline.

## Plan

### Phase 1 — Data model
- Add `background TEXT` column to `volunteers` (additive migration, same pattern as `interest_tags`).
- Add `"background"` to `updateProfile`'s allowed-fields whitelist in `profile.model.js`. `getProfile` already returns it via `SELECT v.*`.

### Phase 2 — Preset option lists (frontend, no backend)
- `frontend/src/constants/volunteerSkills.js` — curated hardcoded list, same `{value, label}` shape as `constants/interests.js`.
- `frontend/src/constants/spokenLanguages.js` — curated list of ISO 639-1 codes relevant to Singapore's volunteer/migrant-worker population, with labels generated via the native `Intl.DisplayNames` API (no dependency, no external API).

### Phase 3 — Shared combobox component
- `frontend/src/components/Form/TagCombobox.vue` — searchable dropdown + chips, click-to-add from a preset list or Enter-to-add a custom value. Replaces the two near-duplicate "type + Enter/comma" blocks in `Portal.vue` for skills and languages.

### Phase 4 — AI skill-suggestion endpoint
- `POST /volunteer/profile/suggest-skills` — `backend/controllers/volunteer/profile.controller.js`, same `openai` client pattern as `match.controller.js`. Body `{ background }` → `{ skills: [...] }`. Pure suggestion call, nothing persisted server-side.

### Phase 5 — Frontend wiring
- `Portal.vue`: new "About you" textarea + "✨ Suggest Skills" button above the Skills field. Suggestions render as clickable "AI Suggested" chips (labeled, not auto-added — CLAUDE.md's AI-content confirmation rule). Background text saves with the rest of the form on normal submit.

## Open questions

None outstanding — design approved in conversation before this doc was written.
