# Volunteer Profile AI Assist — Implemented

## Summary

The volunteer profile (`/volunteer/profile`) now has three additions that feed better data into the existing AI role-match score (`docs/feature/ai-role-matching/`):

1. An "About you" background textarea — a volunteer types something like "I'm a CS student at NUS" and clicks "✨ Suggest Skills" to get AI-suggested skills, shown as clickable chips (nothing auto-adds).
2. Skills and Languages are now a searchable dropdown (`TagCombobox.vue`) instead of pure free typing — click the bar to see preset options, or type a custom value and press Enter (freeform stays allowed either way).
3. The background text itself is saved to the volunteer's profile, so it's there next time they open the page.

## How it works

```mermaid
sequenceDiagram
    participant V as Volunteer (browser)
    participant P as Portal.vue
    participant N as Express/Node
    participant O as OpenAI

    V->>P: types background, clicks "Suggest Skills"
    P->>N: POST /volunteer/profile/suggest-skills { background }
    N->>O: chat completion (background -> 3-6 skill strings)
    O-->>N: skills
    N-->>P: { skills }
    P-->>V: shown as "AI Suggested" chips (click to add)

    V->>P: click Skills/Languages bar
    P->>P: TagCombobox filters preset list as V types
    V->>P: click option, or type+Enter for custom value
    V->>P: click "Save Profile"
    P->>N: PATCH /volunteer/profile (FormData incl. background)
    N-->>P: saved profile
```

## What was built

- **Migration** — `migration_volunteer_background.sql`, applied directly to the live Supabase DB: `background TEXT` on `volunteers`. `database.sql` updated to match.
- **Backend** — `background` added to `profile.model.js`'s `updateProfile` whitelist. New `POST /volunteer/profile/suggest-skills` (`profile.controller.js` / `profile.route.js`), same `openai` client pattern as `match.controller.js`: takes `{ background }`, returns `{ skills: [...] }`, `502` on OpenAI failure, `400` on empty background. Nothing is persisted by this endpoint — only the normal `PATCH` save does that.
- **Frontend constants** — `constants/volunteerSkills.js` (curated skill list) and `constants/spokenLanguages.js` (curated ISO-code list, labels generated via the native `Intl.DisplayNames` API — no dependency, no external API).
- **`components/Form/TagCombobox.vue`** (new) — shared searchable-dropdown-plus-chips widget, used for both Skills and Languages. Filters preset options as you type, excludes already-selected ones, adds a typed value verbatim on Enter if it doesn't match anything (freeform stays possible).
- **`Portal.vue`** — background textarea + Suggest Skills button + suggestion chip row wired in; Skills/Languages free-text blocks replaced with `TagCombobox`; `save()` now includes `background` in the FormData payload.

## Bug found and fixed along the way

Testing this feature end-to-end (save with skills/languages populated) surfaced a **pre-existing bug**, not introduced by this feature: `profile.model.js`'s `updateProfile` was calling `JSON.stringify()` on `skills`/`languages` a second time. Those fields arrive from the frontend's `FormData` body already JSON-encoded as a string (multer parses all non-file form fields as plain strings), so the second `JSON.stringify()` double-encoded them into an invalid Postgres array literal — any Save Profile including skills or languages would 500 with `malformed array literal`. Fixed by `JSON.parse()`-ing the incoming string back into a real array before passing it to the query, letting the `postgres` driver serialize it correctly as `TEXT[]`. This means **saving skills/languages on the volunteer profile was broken before this change** and is now fixed as a side effect.

## Verified

Via Playwright against an isolated auth-bypassed test stack (backend :3001, frontend :5175, `VITE_AUTH_ROLE=volunteer`) with a real `OPENAI_API_KEY`:
- Suggest Skills on a "doctor + weekend football coach" background returned grounded suggestions (Medical Knowledge, Coaching, Communication, Teamwork, Leadership, Cultural Sensitivity); clicking one added it to Skills and removed it from the suggestion row.
- Skills/Languages dropdowns filter correctly and exclude already-selected options; both preset-click and freeform Enter-to-add work.
- Save Profile persists skills, languages, and background; confirmed via full page reload that all three round-trip correctly from the DB.

## Known gaps / follow-ups

- AI suggestions are skills-only (not languages), per the original request's scope.
- Preset skill/language lists are hardcoded, not sourced from an external taxonomy — acceptable per the feature request ("if dont have [an API], just hardcode some choice").
