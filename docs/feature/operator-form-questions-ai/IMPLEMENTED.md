# Operator Sign-Up Form Question Suggestions — Implemented

## Summary

`CustomiseForm.vue` — the "Custom Questions for &lt;event&gt;" modal that opens automatically after an operator publishes an event — now has a "✨ Suggest Questions with AI" button next to its heading. One click suggests 3-5 custom sign-up questions grounded in that specific event's title/description/category (e.g. an Excel workshop gets asked about prior Excel experience and what participants hope to learn; a payslip-literacy session for Tamil speakers would get asked about language/translation needs), replacing the default blank question row.

## How it works

```mermaid
sequenceDiagram
    participant O as Operator (browser)
    participant C as CustomiseForm.vue
    participant N as Express/Node
    participant AI as OpenAI

    O->>C: publishes event -> CustomiseForm opens automatically
    O->>C: clicks "Suggest Questions with AI"
    C->>N: POST /operator/events/suggest-form-questions { title, description, category }
    N->>AI: chat completion (suggest 3-5 grounded questions)
    AI-->>N: suggested questions
    N->>N: validate/clamp maxLen, cap to 5, drop empty labels
    N-->>C: { questions: [{ label, maxLen, required }, ...] }
    C->>C: remove any still-blank question rows, append suggestions
    C-->>O: new question rows shown, ready to edit/reorder/delete before Save Form
```

## What was built

- **Backend** — `suggestFormQuestions` added to `events.controller.js` (alongside `rewriteDescription`/`autofillDetails`, same OpenAI SDK pattern), new route `POST /operator/events/suggest-form-questions`. Requires title or description (not both — an operator might have named the event but not described it yet). Response questions are validated: `maxLen` clamped to 30-300, capped to 5 questions, empty labels filtered out.
- **Frontend** — button added next to the heading in `CustomiseForm.vue`. `suggestQuestions()` calls the endpoint using `props.eventData` (title/description/category — the event just published or selected), filters out any still-blank question rows (so accepting suggestions doesn't leave an empty row dangling), then appends the suggestions as new rows using the same shape the manual "+ Add Question" flow already produces — no new validation or save-path code needed, they're just ordinary question rows from that point on.

## Verified

Via Playwright against an isolated auth-bypassed operator test stack, with a real `OPENAI_API_KEY` — driven through the actual publish flow, not a shortcut:
- Filled out and published a full "Excel Workshop for All" event (name, subheader, dates, location, poster, description, max sign-ups) — confirmed the CustomiseForm modal opened automatically afterward with the correct event context, exactly matching the reported "Custom Questions for Excel Workshop for All" scenario.
- Clicked "Suggest Questions with AI" — 5 grounded questions appeared (experience level, desired topics, accessibility needs, dietary restrictions, how they heard about it), correctly replacing the default blank row rather than leaving it dangling alongside the new ones.
- Confirmed via direct endpoint testing that a description with no language signal correctly avoided a Tamil-workshop-specific "what language do you speak" style question, while a description explicitly about Tamil-speaking beneficiaries did NOT leak into this endpoint's output inappropriately — this endpoint focuses on participant-understanding questions, not volunteer skills (that's the separate `autofill-details` endpoint).

## Known gaps / follow-ups

- No dedicated Undo — suggested rows are ordinary rows once added, removable individually via the existing trash icon. Consistent with how manually-added rows already work; nothing new to build.
- The `type`/`options` fields present in `CustomiseForm.vue`'s `addQuestion()` helper (suggesting multiple-choice support was once planned) are unused dead code — this feature stays within the actually-rendered plain-text-question shape (`label`/`maxLen`/`required`) and doesn't touch that.
