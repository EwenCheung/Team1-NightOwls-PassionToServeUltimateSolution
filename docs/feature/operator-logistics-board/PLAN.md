# Operator Logistics Kanban Board — Plan

## Idea

Ties directly to the nonprofit's named pain point #1: *"Communication between different events interleave... harder to track which event thread has been responded to / handled and which is pending."* A per-event Kanban board gives the operator a live view of what still needs doing for an event, and a way to flag which tasks need help — without digging through WhatsApp/email threads.

This is the "logistics tracking" half of the Operator role's main AI selling point from the root `CLAUDE.md`. The AI-generated part (auto-populating tasks) is deliberately deferred — see Open questions.

## Plan

### Phase 1 — Manual Kanban board
- New `event_tasks` table (event_id, title, status, needs_help, sort_order).
- Backend CRUD + reorder endpoints under `/operator/tasks`, ownership-checked against the operator's own events.
- Frontend: a "Logistics" tab on the event detail page (`Events.vue`) with a three-column board (To Do / In Progress / Done) built with `vuedraggable` — drag between columns changes status, drag within a column reorders.
- Manual "needs help" toggle per task card.

### Phase 2 (not built now) — AI task generation
- "Generate tasks for this event" action that calls an LLM to seed a starter task list from the event's title/description.
- Deferred until the manual board is solid and the team's AI-integration approach (which LLM API, where it's called from) is settled.

## Open questions

- None blocking Phase 1 — AI generation (Phase 2) needs a decision on which LLM API to use, out of scope for this plan.
