# Sign-Up Form Question Types — Plan

## Idea

Custom sign-up questions (`CustomiseForm.vue`) are free text only today — `form_fields` has no concept of a question type. An operator wanting to ask "What's your experience level with Excel?" can only get a paragraph answer back, when a dropdown of Beginner/Intermediate/Advanced would be far more useful to both sides: faster for the beneficiary to answer, and actually analyzable for the operator instead of unstructured prose. This adds three new answer types — Single Select, Dropdown, Multiple Select — alongside the existing Short Answer, end to end: the builder, the beneficiary-facing sign-up form, and the backend that validates/stores answers. The AI question-suggester (`docs/feature/operator-form-questions-ai/`) is extended in the same pass to suggest a type where one is obviously better than free text, since it's a small extension of a prompt/response shape that already exists.

## Plan

### Phase 1 — Data model
- Additive migration: `form_fields` gains `type TEXT NOT NULL DEFAULT 'text'` (`text` | `single_select` | `dropdown` | `multi_select`) and `options TEXT[]`. Existing rows default to `type='text'`, `options=NULL` — no backfill needed, fully backward compatible.

### Phase 2 — Backend
- `forms.model.js`: `createForm` accepts/validates `type`+`options` per field (2+ non-empty options required for non-`text` types). `fetchFormWithFields` selects the new columns.
- `createSubmission`'s answer validation branches by field type instead of assuming every answer is a string: `text` unchanged; `single_select`/`dropdown` validate the answer is one of `field.options`; `multi_select` accepts an array, each entry validated against `field.options`. The `answers` column is already JSONB, so storing an array needs no schema change there.

### Phase 3 — Operator builder (`CustomiseForm.vue`)
- Per-question type selector (Short Answer / Single Select / Dropdown / Multiple Select), default Short Answer.
- Choosing a select-based type reveals an options editor (add/remove option rows, minimum 2 enforced same way the existing label/maxLen validation works).

### Phase 4 — Beneficiary sign-up form (`RegistrationFormModal.vue`)
- Replace the single always-a-textarea renderer with a per-type one: `text` unchanged, `single_select` → radio group, `dropdown` → native `<select>`, `multi_select` → checkbox group (answer stored as an array).
- `isFormValid` updated to handle an array answer for `multi_select` instead of assuming every answer is a trimmable string.

### Phase 5 — AI suggestion tie-in
- `suggestFormQuestions`'s prompt/response extended to optionally suggest `type`+`options` per question (e.g. "Experience level" → dropdown with Beginner/Intermediate/Advanced), defaulting to `text` for genuinely open-ended questions. `CustomiseForm.vue`'s suggestion-acceptance code passes the suggested type/options straight into the same question-row shape Phase 3 already builds.

## Open questions

None — both open design calls (AI-type-suggestion timing, volunteer scope) resolved in conversation before this doc was written: include AI type suggestions now; scope stays beneficiary-only, matching where custom sign-up questions already exist (volunteers don't have a custom-question sign-up flow at all today, and building one is out of scope here).
