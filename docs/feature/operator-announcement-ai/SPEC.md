# Operator announcement AI assist — spec

## Scope

**In:**
- Rewrite the announcement body with AI.
- Autofill title, audience, and type from the body, only when those fields
  are still empty.
- Remove the fixed character caps on announcement title/description
  (DB + form).
- Enlarge the announcement modal.

**Out:**
- Suggesting an event to attach — the operator picks the event themselves;
  it's context for the other suggestions, not something to guess.
- Rewriting the title (title is generated, not rewritten — there's no
  existing title text worth improving before one is picked).

## Data model

`announcements.title` and `announcements.description`: `VARCHAR(30)` /
`VARCHAR(250)` → `TEXT`. Additive, lossless — existing rows are copied
as-is. See `migration_announcement_length_limits.sql`.

## API

### `POST /operator/announcements/rewrite-description`

Request: `{ title?: string, body: string, eventTitle?: string }`
Response: `{ description: string }`
Errors: `400` if `body` is empty/whitespace-only; `503` if no
`OPENAI_API_KEY`; `502` on a failed/unparseable AI call.

### `POST /operator/announcements/autofill-details`

Request: `{ body: string, eventSelected: boolean }`

`eventSelected` gates which audiences the model is allowed to suggest — see
Inputs/Outputs below.

Response:
```json
{ "title": "string, max ~30 chars", "audience": "one of the 5 values, or ''", "type": "one of the 4 values, or ''" }
```
Errors: same shape as rewrite-description.

Both routes follow the same controller pattern already used for events
(`backend/controllers/operator/events.controller.js`'s `rewriteDescription`/
`autofillDetails`): OpenAI client constructed once per module, prompt with
explicit "don't invent facts" framing, markdown-fence-stripped JSON parse,
per-field validation against a fixed allowlist before returning to the
client.

## UI states

- Both buttons disabled while `body` is empty/whitespace, and while a
  request for that button is in flight (own button shows "Rewriting…" /
  "Filling in…").
- Rewrite stashes the previous body and shows "Undo" until the body is
  edited again or the form closes — identical to the event form's pattern.
- Autofill never overwrites a field that already has a value: title only
  fills if empty, audience only if unset, type only if unset.
- A failed call shows a small inline error under the relevant control; the
  rest of the form stays usable.
- AI-suggested content is not visibly tagged in the UI beyond the button
  label itself (same as the event form's existing AI buttons) — the
  operator sees exactly what landed in the editable fields and can change
  any of it before posting; nothing is sent without the explicit Post/Update
  click.

## Inputs / outputs / fallback (AI specifics)

**Rewrite:** input is the current body, the title if set, and the selected
event's title if one is chosen — used as context only, never invented.
Output is a full replacement for the body, plain text, no markdown.

**Autofill:**
- `title`: short, derived from the body's actual content. Truncated to a
  reasonable length by convention (~30 chars), not enforced by the DB
  anymore — there is no hard failure mode from a longer title.
- `audience`: one of the 5 vocabulary values
  (`all_beneficiaries` | `event_participants` | `all_volunteers` |
  `event_volunteers` | `everyone`). When `eventSelected` is `false`, the
  model is only offered `all_beneficiaries` | `all_volunteers` | `everyone`
  — event-scoped values are structurally excluded from the prompt, not
  just discouraged, so there's nothing to filter after the fact.
- `type`: one of `update` | `cancelled` | `rescheduled` | `new_event`,
  inferred from the body's tone/content (e.g. "the event is cancelled" →
  `cancelled`). Defaults to `''` (no suggestion) if genuinely ambiguous —
  guessing wrong here is worse than leaving it for the operator to pick,
  since type carries real meaning (a red "Cancelled" badge).

Any field the model can't confidently derive is omitted/empty rather than
guessed, matching the "don't invent facts" convention used elsewhere in
this codebase's AI features.

**Human confirmation:** identical to every other AI-assist button in this
app — output lands in editable form fields, nothing is sent until the
operator explicitly clicks Post/Update.
