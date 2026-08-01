# Operator Sign-Up Form Question Suggestions — Spec

## Scope

**In:** one endpoint that suggests 3-5 custom sign-up questions from an event's title/description/category; one button in `CustomiseForm.vue` wired to it.

**Out:** suggesting question *types* beyond the plain free-text field the form already supports (no multiple-choice, no dropdowns — `CustomiseForm.vue` doesn't render those even though some dead `type`/`options` fields exist in its `addQuestion()` helper). No persistence of suggestion history.

## API / interface

### `POST /operator/events/suggest-form-questions`

Request:
```json
{ "title": "Excel Workshop for All", "description": "Join us for an exciting Excel Workshop...", "category": "skill_enhancement" }
```

- `title` or `description` required (at least one non-empty) — `400` otherwise. `category` optional context.
- Requires an operator session (`requireAuth("operator")` on the whole `/operator` tree) — no DB read/write.

Response `200` — always 0-5 questions, each validated/capped server-side (`maxLen` clamped to 30-300, `label` required non-empty, array capped to 5 entries):
```json
{
  "questions": [
    { "label": "What is your current experience level with Excel?", "maxLen": 50, "required": false },
    { "label": "Do you have any accessibility needs we should be aware of?", "maxLen": 150, "required": false }
  ]
}
```

- OpenAI unavailable/error → `502`. Missing `OPENAI_API_KEY` → `503`.

## UI

**`CustomiseForm.vue`**:
- "✨ Suggest Questions with AI" button next to the "Custom Questions for &lt;event&gt;" heading. Disabled while a request is in flight (label becomes "Suggesting…").
- On click: calls the endpoint with `{ title, description, category }` from `props.eventData` (the just-created/selected event). On success: any question rows still blank (label empty — i.e. the default placeholder row, or any the operator added but never filled in) are removed, then the suggested questions are appended as new rows, each with a fresh `id`.
- Error: inline red text under the heading ("Couldn't suggest questions, try again"), existing rows untouched.
- No Undo — suggested rows are just normal question rows once added, removable individually via the existing trash-icon control like any manually-added question. Nothing is saved until "Save Form" is clicked.

## AI behavior

- **Input:** the event's title, description, category — whichever are available. Never invents an event context; if neither title nor description is present, the endpoint refuses rather than guessing.
- **Output:** 3-5 questions grounded in what the specific event actually is (not reusable generic filler), each with a suggested `maxLen` (expected answer length) and `required` (true only when the organiser genuinely needs the answer to run the event safely/well — e.g. accessibility needs — false by default).
- **Explicitly told not to duplicate:** the form already auto-collects Name/Email/Telegram; the prompt tells the model not to re-ask for those.
- **Human confirmation:** suggested questions land as ordinary editable rows in a draft form — the operator can edit, reorder (drag handle), or delete any of them before "Save Form" actually persists anything. Nothing is auto-saved.
