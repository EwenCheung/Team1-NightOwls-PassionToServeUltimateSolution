# Volunteer Profile AI Assist — Spec

## Scope

**In:**
- `background` text field on the volunteer profile, persisted.
- AI endpoint that turns that text into suggested skills.
- Preset-list combobox for both `skills` and `languages`, with freeform custom entries still allowed (existing free-text data must keep working).

**Out:**
- AI suggesting languages from the background text (skills only, per the feature request).
- Restricting skills/languages to the preset list — freeform stays allowed.
- Any change to the availability picker or to the matching algorithm itself (`ai-role-matching`) — this feature only improves the inputs that algorithm reads.

## Data model

`volunteers` table: add one column.

```sql
ALTER TABLE public.volunteers ADD COLUMN IF NOT EXISTS background TEXT;
```

No RLS change — same row-owner access as the rest of the `volunteers` table.

## API / interface

### `POST /volunteer/profile/suggest-skills`

Request:
```json
{ "background": "I am a CS student at NUS, also volunteer as a football coach on weekends" }
```

Response `200`:
```json
{ "skills": ["Computer Literacy Training", "IT Support", "Sports Coaching", "Public Speaking"] }
```

- Requires `req.session.user.volunteer_id` (same auth pattern as the rest of `volunteer/profile.route.js`).
- `background` empty/whitespace-only → `400`.
- OpenAI call (`gpt-4o-mini`, same client construction as `match.controller.js`), prompt asks for a raw JSON array of 3-6 relevant skill strings grounded in the background text — not restricted to the preset list.
- OpenAI failure or unparsable response → `502` with a plain error message; frontend shows an inline error, not a crash. Nothing is persisted by this endpoint regardless of outcome.

### `PATCH /volunteer/profile` (existing)

- `background` added to the accepted `FormData` fields, alongside `name`/`email`/`skills`/`languages`/`availability`. Saved as plain text, no special handling.

## UI

**`Portal.vue`**, new section above "Skills":
- Textarea, placeholder "e.g. I'm a CS student at NUS" — label: "Tell us about yourself (optional) — AI can suggest skills from this."
- "✨ Suggest Skills" button, disabled while `background` is empty or a request is in flight.
- States: idle (button enabled) → loading (spinner, button disabled) → suggestions shown as a labeled "AI Suggested" chip row beneath the Skills combobox, each chip clickable to add to `form.skills` (removed from the suggestion row once added, or visually marked added — click is idempotent either way) → error (inline red text, "Couldn't get suggestions, try again", button re-enabled).
- Suggestions are not saved anywhere themselves; only whatever ends up in `form.skills` gets saved, on the existing "Save Profile" submit.

**Skills field** — replaced with `<TagCombobox v-model="form.skills" :options="VOLUNTEER_SKILL_OPTIONS" placeholder="Add a skill" />`.

**Languages field** — replaced with `<TagCombobox v-model="form.languages" :options="SPOKEN_LANGUAGE_OPTIONS" placeholder="Add a language" />`.

**`TagCombobox.vue`** states:
- Closed: input bar showing placeholder, existing chips above it (same chip+× UI as today).
- Focused/typing: dropdown of options whose label matches the typed text (case-insensitive substring), already-selected options excluded from the list.
- No match for typed text: dropdown shows nothing selectable, but Enter still adds the typed text verbatim as a custom chip (freeform allowed, per design decision).
- Click an option or press Enter: adds to `v-model` array, clears input, closes dropdown.
- Existing per-chip × removal button unchanged.

## AI behavior

- **Inputs:** the volunteer's freeform background text (nothing else — no existing skills/languages sent, since the point is discovering new ones, not re-deriving what's already listed).
- **Outputs:** a JSON array of skill strings, rendered as suggestion chips.
- **Fallback:** OpenAI unavailable/error → inline error message, existing profile fields remain fully usable without the AI assist (matches the app-wide convention that AI features degrade gracefully rather than blocking core flows).
- **Human confirmation:** suggestions are inert until clicked — clicking adds a chip to the in-progress form, which itself isn't persisted until "Save Profile" is submitted. No suggestion is ever auto-added or auto-saved.
