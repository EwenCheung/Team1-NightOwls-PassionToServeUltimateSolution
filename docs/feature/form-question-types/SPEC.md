# Sign-Up Form Question Types — Spec

## Scope

**In:** four question types (Short Answer / Single Select / Dropdown / Multiple Select) for beneficiary-facing event sign-up forms, end to end — builder, submission, storage, validation. AI question-suggester extended to suggest a type where appropriate.

**Out:** volunteer sign-up (no custom-question flow exists there today — not being added). Editing question type on a form that already has submissions (no migration of existing free-text answers into a new type's option set — changing a live form's type after answers exist is the operator's call to make carefully, not something this feature guards against beyond normal field validation). Conditional/branching questions, file-upload answers, or any type beyond the four listed.

## Data model

```sql
ALTER TABLE public.form_fields
  ADD COLUMN type    TEXT NOT NULL DEFAULT 'text',
  ADD COLUMN options  TEXT[];
```

- `type`: one of `text` | `single_select` | `dropdown` | `multi_select`. Existing rows default to `text` — no behavior change for any form created before this ships.
- `options`: `NULL`/empty for `text`. For the other three types, 2+ non-empty strings, enforced at write time (`createForm`/whatever later gains an edit-fields path).

No RLS change — same row-owner access as the rest of `form_fields`/`forms`.

## API / interface

### `POST /forms` (existing, extended)

Each field in the request `fields` array gains two optional keys:
```json
{ "name": "excel_experience", "label": "What's your experience level with Excel?", "required": false, "maxLen": 50, "type": "dropdown", "options": ["Beginner", "Intermediate", "Advanced"] }
```
- `type` omitted → defaults to `text` (fully backward compatible with the existing `CustomiseForm.vue` payload shape).
- `type` present and non-`text` with fewer than 2 non-empty `options` → `400`.

### `POST /forms/:id/submissions` (existing, validation extended)

`answers[field.name]` validated by the field's `type`:
- `text`: string, ≤ `maxLen` (unchanged from today).
- `single_select` / `dropdown`: string, must exactly match one of `field.options`.
- `multi_select`: array of strings, every entry must match one of `field.options`. Empty array allowed unless `required`.

Any mismatch → `400` with the existing `Field ${name} ...` error convention.

### `POST /operator/events/suggest-form-questions` (existing, response extended)

Each suggested question gains optional `type`/`options`, same rules as the create-form endpoint:
```json
{ "label": "What's your experience level with Excel?", "maxLen": 50, "required": false, "type": "dropdown", "options": ["Beginner", "Intermediate", "Advanced"] }
```
The prompt is told: default to `text` for genuinely open-ended questions (e.g. "what would you like to learn"); use `dropdown` for a question with 3-6 natural mutually-exclusive answers; use `multi_select` only when multiple answers can genuinely apply at once (e.g. dietary restrictions); `single_select` is available but the prompt leans toward `dropdown` for anything with more than ~4 options to keep the sign-up form compact.

## UI

**`CustomiseForm.vue`** — each question card gains:
- A "Question Type" selector: Short Answer (default) / Single Select / Dropdown / Multiple Select.
- When a select-based type is chosen: an options list (text input per option, "+ Add Option" button, per-option remove button). Validation mirrors the existing label/maxLen pattern — fewer than 2 non-empty options blocks Save Form with an inline error, same style as `errors[q.id].label`.
- The disabled "Answer text" preview at the bottom of each card reflects the chosen type (disabled radio list / disabled select / disabled checkbox list) instead of always showing a text box, so the operator can see roughly what the beneficiary will see.
- AI-suggested questions (`suggestQuestions()`) now carry `type`/`options` straight from the API response into the same question-row shape the manual builder already produces — no separate code path.

**`RegistrationFormModal.vue`** — per question, rendered by type:
- `text`: unchanged (existing textarea + character counter).
- `single_select`: radio button group, one selection, `formAnswers[name]` = the selected option string.
- `dropdown`: native `<select>` with a blank/placeholder first option, `formAnswers[name]` = the selected option string.
- `multi_select`: checkbox group, `formAnswers[name]` = array of checked option strings (initialized to `[]`, not `''`).
- `isFormValid`: branches by type — `multi_select` requires `array.length > 0` when required; everything else keeps the existing `string.trim().length > 0` check.

## AI behavior (question-type suggestion)

- **Input:** same as today (event title/description/category) — no new input needed, type is inferred from the nature of each suggested question itself.
- **Output:** each suggested question additionally carries `type` and, when non-`text`, 2-6 `options`.
- **Fallback:** if the model omits `type`/`options` or returns something invalid (wrong type name, fewer than 2 options for a non-text type), the backend falls back that single question to `type: "text"` rather than rejecting the whole suggestion batch — one malformed suggestion shouldn't cost the other four.
- **Human confirmation:** unchanged from the existing suggest-questions behavior — suggestions land as ordinary editable rows (now including an editable options list) that the operator can change or delete before Save Form. Nothing is auto-published.
