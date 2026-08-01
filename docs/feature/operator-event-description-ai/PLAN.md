# Operator Event Description AI Rewrite — Plan

## Idea

Operators writing a new event today have to write the public-facing description themselves — a rough, functional draft that doesn't necessarily read as something a volunteer or beneficiary would want to sign up for. This adds a "Rewrite with AI" button next to the Description field on the New Event form: the operator writes a rough description, clicks the button, and gets back an enticing, event-marketing version grounded in what they wrote (not invented from scratch). Not one of CLAUDE.md's two named AI selling points, but it's a small, low-cost addition to the Operator role's existing AI surface (task generation, role-match) that directly serves the same goal — cutting the admin/writing burden on organisers.

## Plan

- Backend: `rewriteDescription` in `events.controller.js`, same OpenAI SDK client pattern as `match.controller.js`/`profile.controller.js` (simplest of the two existing AI-call styles in this codebase, and this doesn't need JSON parsing — just returns rewritten prose). New route `POST /operator/events/rewrite-description`, stateless — no event_id, no DB write, works for both the New Event and Edit Event forms.
- Frontend: "✨ Rewrite with AI" button next to the Description label in `NewEventForm.vue`. Click → replaces `form.description` with the AI version and shows an "Undo" link that restores what the operator had typed. Disabled when the description is empty (nothing to rewrite from) or a request is in flight.

## Open questions

None — design (replace-in-place + Undo, confirmed over side-by-side preview) approved in conversation before this doc was written.
