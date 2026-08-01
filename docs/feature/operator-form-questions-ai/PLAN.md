# Operator Sign-Up Form Question Suggestions — Plan

## Idea

When an operator publishes an event, `CustomiseForm.vue` opens automatically to build the sign-up form's custom questions (beyond the auto-collected Name/Email/Telegram). Today that starts from one blank question the operator has to write from scratch. This adds a "✨ Suggest Questions with AI" button that, from the event's title/description/category, suggests 3-5 questions tailored to that specific event — grounded in what the event actually is, so the organiser learns more about who's signing up (experience level, expectations, accessibility/dietary needs) instead of generic filler. Sibling feature to `docs/feature/operator-event-description-ai/` — same "cut the organiser's writing burden" motivation, different UI surface (the sign-up form builder, not the event-creation form itself).

## Plan

- Backend: `suggestFormQuestions` in `events.controller.js` (same file as the other two event-creation AI endpoints), same OpenAI SDK pattern. New route `POST /operator/events/suggest-form-questions`.
- Frontend: button next to the "Custom Questions for ..." heading in `CustomiseForm.vue`. On click, clears any still-blank placeholder question rows and appends the AI's suggestions as new rows — same shape (`label`, `maxLen`, `required`) the manual "+ Add Question" flow already produces, so no new UI/validation path needed.

## Open questions

None — scope matched the user's own description directly ("ai will create suggestion questions... for letting the organizer know the participants more").
