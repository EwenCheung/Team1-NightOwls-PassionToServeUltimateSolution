# Operator Event Description AI Rewrite — Spec

## Scope

**In:**
- An endpoint that rewrites a rough event description into an enticing one; one button on the New/Edit Event form wired to it.
- A second endpoint that, from the description alone, suggests the event's Title, Subheader, Category, Interest Tags, and — for the volunteer-facing fields — Skills Needed and Languages Needed. Two buttons trigger the same action: one near the description (fills everything), one inside the Volunteers Needed panel (same call, for discoverability right where Skills/Languages Needed live). Both only fill fields still left empty.

**Out:** generating a description from nothing (title only) — the operator must have written something first, same as every other "AI assist" input in this codebase (suggest-skills needs a background, generate-tasks needs a saved event). No persistence of rewrite history; no side-by-side diff view. Autofill never touches logistics fields it can't actually infer (date, time, location, sign-up caps, how many volunteers are needed) — only content/categorization fields, including what skills/languages those volunteers should have.

## API / interface

### `POST /operator/events/rewrite-description`

Request:
```json
{ "title": "Computer Basics Workshop", "description": "we teach old people how to use computer, tuesday 2pm, need volunteers", "category": "skill_enhancement" }
```

- `description` required (non-empty after trim) — `400` otherwise. `title` is optional (used as prompt context when present) — an operator writing the description before naming the event must not get a hard failure.
- `category` optional — one of the existing event categories (`distribution` | `wellness` | `skill_enhancement`), used to nudge tone (e.g. skill-enhancement description should read encouraging/patient, wellness should read relaxed/inviting).
- Requires an operator session (`req.session.user.operator_id`), same as every other route in `operator/events.route.js` — no DB read/write, purely to keep the endpoint behind the same auth as the rest of the operator surface.

Response `200` — always three short flowing paragraphs separated by blank lines (`\n\n`, no literal section labels), rendered as-is since the description field already displays with `white-space: pre-line`:
```json
{ "description": "Join us for an exciting Excel Workshop where you can learn how to use this powerful tool! Whether you're a complete beginner or just want to sharpen your skills, this is the perfect place to start.\n\nYou'll gain valuable, practical skills you can use right away — and no experience is needed at all!\n\nWe can't wait to see you there — come join us, it's completely free!" }
```

- OpenAI unavailable/error → `502`, plain error message.
- Missing `OPENAI_API_KEY` → `503` (same convention as `generateTasks.js`).

### `POST /operator/events/autofill-details`

Request:
```json
{ "description": "we teach old people how to use computer, tuesday 2pm, need volunteers, free" }
```

- `description` required (non-empty after trim) — `400` otherwise.
- Requires an operator session, same as `rewrite-description` — no DB read/write.

Response `200` — always all six keys; `category`/individual `interest_tags` are validated server-side against the known value sets (`distribution`/`wellness`/`skill_enhancement`; the 7 interest tags from `constants/interests.js`) and dropped/blanked if the model returns anything else. `skills_needed`/`languages_needed` are freeform (same as the form fields themselves) but capped to 4 entries each, 40 characters per entry:
```json
{
  "title": "Understanding Payslips and Budgeting",
  "subheader": "Help Tamil workers with payslip translation and budgeting",
  "category": "skill_enhancement",
  "interest_tags": ["financial_literacy", "language_literacy"],
  "skills_needed": ["Translation", "Teaching", "Patience with Beginners"],
  "languages_needed": ["Tamil"]
}
```

`skills_needed`/`languages_needed` describe what the *volunteers* need, not what beneficiaries will learn — the prompt is explicit about this distinction. `languages_needed` is deliberately conservative: it's left empty unless the description clearly implies volunteers need to speak a specific language (e.g. "we teach old people computers" → no language signal → `[]`; "help Tamil-speaking workers... need volunteers who can translate" → `["Tamil"]`).

- OpenAI unavailable/error → `502`. Missing `OPENAI_API_KEY` → `503`.

## UI

**`NewEventForm.vue`**, Description field (used for both create and edit):
- "✨ Rewrite with AI" button next to the field label. Disabled when `form.description` is empty/whitespace, or a request is in flight (label becomes "Rewriting…").
- On click: calls the rewrite endpoint with `{ title: form.event_name, description: form.description, category: form.category }`. On success, the original text is stashed, `form.description` is replaced with the AI version, and an "Undo" link appears next to the button.
- Clicking "Undo" restores the stashed original and hides the Undo link. Editing the textarea manually after a rewrite also just works normally (Undo still available until the operator navigates away or rewrites again, at which point the stash updates to the pre-that-rewrite text).
- Error: inline red text below the button ("Couldn't rewrite, try again"), button re-enabled, textarea untouched.
- Below the textarea: "🪄 Fill in details with AI" button, same empty/in-flight disabled rule, with a small caption explaining it only fills empty fields. On click: calls the autofill endpoint with `{ description: form.description }`, then for each of `event_name`, `subheader`, `category`, `interest_tags`, `skills_needed`, `languages_needed` — sets it **only if currently empty** (empty string / empty array). Fields the operator already filled in or picked are left untouched, no exceptions, no overwrite option. No Undo needed for this one, since nothing pre-existing is ever replaced.
- A second, smaller "✨ Suggest skills & languages with AI" button lives inside the Volunteers Needed panel itself (only visible when `max_volunteers > 0`), right above the Skills/Languages Needed inputs. It calls the exact same `autofillDetails()` function/endpoint — placed there purely for discoverability, since an operator scrolled down to that panel might not notice the button up near Description also covers these two fields.

## AI behavior

**Rewrite:**
- **Input:** the operator's own rough description text, plus title and category for context when present — never generates from nothing.
- **Output:** three short flowing paragraphs, in order — what the event is and its hook, what the reader personally gains, a warm energetic invitation to come — written as natural prose, no literal section labels ("Summary:" etc.), plain text, no markdown/bullets.
- **Tone:** genuinely excited and encouraging, "like a friend enthusiastically inviting someone, not a brochure" — exclamation marks where natural, not corporate/formal.
- **Audience awareness:** the prompt explicitly reminds the model that many readers are migrant worker beneficiaries in Singapore who may not be fluent English speakers — write in simple, warm, jargon-free language; reassure "no experience needed" and mention "free" where true and supported by the rough draft (never invented).

**Autofill:**
- **Input:** the description text only (whichever is currently in the textarea — rewritten or original, doesn't matter, it's just source text).
- **Output:** a title (≤40 chars, matching the field's own limit), a short subheader tagline, one category or none, zero or more interest tags, and — describing what the *volunteers* need, not what beneficiaries learn — 0-4 skills and 0-4 languages. Category/interest tags are validated server-side against the known value sets before being returned, so a hallucinated value can never reach the form. Languages are only suggested when the description clearly implies a language need — never guessed.
- **Human confirmation, both endpoints:** the result lands in editable draft fields, not a published event — the operator can edit, clear, or override anything before Publish. Nothing is auto-published. Rewrite additionally offers Undo since it overwrites an existing field; Autofill never overwrites, so there's nothing to undo.
