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

### Phase 2 — Task detail + role tag + AI task generation
Manual board (Phase 1) is solid; building the deferred AI half now, plus two structural additions it depends on:
- **`description` and `role` fields on tasks.** `role` is a short categorical tag (e.g. "Photography", "Registration") distinct from the free-text `title` — cleaner signal for the AI role-match score than fuzzy-matching against the title, and gives the People Management "Tasks" column something compact to show.
- **Task detail modal.** Card fronts were getting crowded (title, assignee dropdown, score tooltip, needs-help, delete all crammed in). Scoped-down Trello-style modal (not full parity — no labels/checklist/attachments/comment log, those aren't pain points here): title, role, description, the assignee picker (moved here from the card front to declutter it), needs-help.
- **"Generate tasks with AI" button** on the Logistics tab. Manual trigger, not automatic on event creation — reviewable, doesn't surprise the operator, and keeps the AI-generated content clearly opt-in per `CLAUDE.md`'s labeling convention. Input: event title + description. Output: an array of `{ title, role, description }` drafts, inserted into the To Do column exactly like manually-created tasks — fully editable/deletable afterward, no special "pending approval" state needed since nothing it does is irreversible.

## Open questions

- None blocking. LLM choice: reuses the same OpenAI key/pattern already wired up for the AI role-match blurb (`backend/utils/matchBlurb.js`).
