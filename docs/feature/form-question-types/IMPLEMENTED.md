# Sign-Up Form Question Types — Implemented

## Summary

Custom sign-up questions (`CustomiseForm.vue`) now support four answer types instead of only free text: Short Answer (unchanged), Single Select, Dropdown, and Multiple Select. Each question gets an "Answer Type" selector; choosing a select-based type reveals an options editor. The beneficiary-facing sign-up form (`RegistrationFormModal.vue`) renders the matching widget — radio buttons, a native dropdown, or checkboxes — and the backend validates submitted answers against each field's declared options, accepting an array for multi-select. The AI question-suggester (`docs/feature/operator-form-questions-ai/`) now also picks a sensible type per suggestion — e.g. "experience level" comes back as a dropdown with Beginner/Intermediate/Advanced instead of free text.

## How it works

```mermaid
sequenceDiagram
    participant O as Operator (browser)
    participant C as CustomiseForm.vue
    participant N as Express/Node
    participant B as Beneficiary (browser)
    participant R as RegistrationFormModal.vue

    O->>C: sets a question's Answer Type to Dropdown/Select/Multi-select
    C->>C: reveals options editor, auto-seeds 2 blank options
    O->>C: fills in question + options, clicks Save Form
    C->>N: POST /forms { fields: [{ label, type, options, ... }] }
    N->>N: validate: non-text types need 2+ options
    N-->>C: form saved

    B->>R: opens sign-up form for the event
    R->>N: GET /forms/:id
    N-->>R: fields (incl. type + options)
    R->>R: renders radio group / select / checkboxes per field.type
    B->>R: fills answers, submits
    R->>N: POST /forms/:id/submissions { answers }
    N->>N: validate each answer against its field's type + options
    N-->>R: submission accepted
```

## What was built

- **Data model** — additive migration `migration_form_field_types.sql`: `form_fields` gains `type TEXT NOT NULL DEFAULT 'text'` and `options TEXT[]`. Existing rows default to `type='text'` — zero behavior change for any form created before this shipped. `database.sql` updated to match.
- **Backend (`forms.model.js`)** — `createForm` validates `type`/`options` per field (non-`text` types need 2+ non-empty options). `createSubmission`'s answer validation now branches by field type: `text` unchanged; `single_select`/`dropdown` require the answer to be a string matching one of the field's options; `multi_select` requires an array where every entry matches an option. `VALID_TYPES`/`SELECT_TYPES` exported so `events.controller.js` can reuse the same list rather than duplicating it.
- **AI suggestions (`events.controller.js`)** — `suggestFormQuestions`'s prompt now asks for a `type` (defaulting to `text` for open-ended questions, `dropdown` for 3-6 mutually-exclusive options, `single_select` for 2-4, `multi_select` when multiple answers can apply at once) plus `options` when non-text. Response mapping falls a single malformed suggestion back to `type: "text"` rather than discarding the whole batch.
- **Operator builder (`CustomiseForm.vue`)** — "Answer Type" selector per question; picking a select-based type swaps the disabled text preview for a live options editor (add/remove option rows, auto-seeded with 2 blank ones on type change). `getFields()`/`validateQuestions()` updated to include type/options and require 2+ non-empty options for select types. AI-suggested questions now carry their type/options straight into the same row shape the manual builder produces.
- **Beneficiary sign-up (`RegistrationFormModal.vue`)** — per-question rendering now branches on `question.type`: `text` (unchanged textarea), `dropdown` (native `<select>`), `single_select` (radio group), `multi_select` (checkbox group, answer initialized as `[]` not `''`). `isFormValid` branches accordingly for the required-field check.

## Verified

Backend logic verified directly against the model (bypassing HTTP, see note below): created a form with a dropdown, a multi-select, and a text field; a valid submission (including an array answer for multi-select) succeeded; an invalid dropdown value and a non-array multi-select answer were both correctly rejected with clear error messages.

AI suggestion endpoint verified via curl: for an Excel workshop description, "experience level" came back as `dropdown` (Beginner/Intermediate/Advanced), "dietary restrictions" as `multi_select`, "goal for attending" as `single_select`, and genuinely open-ended questions stayed `text` — the model reasoned about type per-question correctly, not a fixed pattern.

Full UI flow verified via Playwright, driven through the real app (not shortcuts) for the parts the harness could support:
- **Operator builder**: published a real event, opened the auto-triggered Custom Questions modal, switched a question to Dropdown (options editor appeared, 2 blank options auto-seeded), added and removed option rows, then clicked "Suggest Questions with AI" — the AI-suggested questions were appended below the manually-configured one (which was correctly preserved, not overwritten) with a mix of dropdown/text/multi-select types, each rendering its correct editor.
- **Beneficiary sign-up**: since the operator builder's Save Form couldn't be driven through this harness (see gap below), the form was created directly via the model (same code path, just skipping the broken HTTP hop) and linked to a real event. Opened the real sign-up flow as a beneficiary, confirmed the dropdown/checkboxes/textarea all rendered correctly with required-state validation, selected a dropdown value (had to use Playwright's native select tool — a raw DOM value-setter doesn't survive Vue's reactivity) and two checkboxes, submitted, and confirmed via direct DB query that the answer was stored correctly — `dietary: ["Vegan", "Halal"]` as a real array, `experience: "Beginner"` as a string.
- All test data (forms, submissions, the test event, the test registration) cleaned up afterward.

## Bugs found and fixed while verifying with a real account

Save Form was broken for two independent reasons, discovered in sequence:

1. **Dev-auth-bypass artifact (test-harness-only, not fixed — see below).** Under `AUTH_DISABLED=true`, `/forms` is mounted as `app.use("/forms", requireAuth(), formRoute)` — no role argument — so the dev-bypass path (`DEV_USERS[role] ?? DEV_USERS.beneficiary`) always injects a beneficiary session regardless of which role the testing frontend is set to. `postCreateForm` then reads `req.session.user.operator_id` (undefined for a beneficiary session) and the ownership check in `updateEvent` throws "Not your event" (403). Confirmed this was purely a test-harness issue: logging in with a **real** Supabase account made the 403 disappear completely.
2. **Real bug, affecting every real user, fixed.** `CustomiseForm.vue:282` read `const formID = res._id` — a leftover from this app's original MongoDB-based forms backend (Mongoose documents use `_id`). The backend was migrated to Postgres a while ago, where `createForm` returns a row with `id`, not `_id`. So `formID` has always been `undefined`; `FormData.append('form_id', undefined)` stringifies to the literal text `"undefined"`, which Postgres then fails to parse as an integer for the `form_id` column — a `500 Internal Server Error`. This means **no operator, real or dev-bypassed, has ever been able to successfully save a custom-questions form since the Mongo→Postgres migration** — nothing to do with question types, it just hadn't been caught because the flow was never driven end-to-end with a real account until now. Fixed by reading `res.id` instead; also removed two stray leftover `console.log` debug statements on the same lines.

Re-verified after the fix, logged in as the real account (`yiwencheung@gmail.com`, operator role "Ewen"): published a real event, added a question, clicked Save Form — succeeded with no error, modal closed normally. Confirmed via direct DB query: `events.form_id` was a real integer correctly pointing at the new `forms` row, and the question (including the new `type`/`options` columns) was stored correctly. Test event and form deleted afterward to avoid cluttering the real account.

## Known gaps / follow-ups

- **The dev-auth-bypass issue (#1 above) is still unfixed** — `/forms` needs `requireAuth("operator")` (or similar) on its authoring routes to be testable via `AUTH_DISABLED` locally. Left open since it's a shared-auth-routing change outside this feature's scope; real users are unaffected. Worth a follow-up if local dev-bypass testing of forms matters going forward.
- No editing of question type/options on a form that already has submissions — changing a live form's type after real answers exist could orphan old free-text answers against new option sets; not guarded against beyond normal field validation, per spec.
- Single Select vs Dropdown are both implemented but functionally similar (both single-choice); the AI leans toward Dropdown once there are more than ~4 options to keep the sign-up form visually compact, per the prompt instructions.
- `CustomiseForm.vue`'s `submitForm()` does a `POST /forms` followed by a separate `PATCH /operator/events/:id` to set `form_id` — but `postCreateForm` on the backend already links the form to the event in that same POST request. The second PATCH is redundant (harmless now that `formID` is correct, just an extra round-trip) — not touched here since it wasn't part of what broke, but worth simplifying in a future pass.
