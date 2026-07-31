# Operator Logistics Kanban Board — Spec

## Scope

**In:** per-event task board, manual create/edit/delete/reorder/move-status, a manual "needs help" flag per task.

**Out (explicitly, not a gap-fill target for this pass):** AI-generated tasks, task assignment to specific volunteers, due dates/reminders, cross-event task views. All future work.

## Data model

New table `public.event_tasks`:

| column | type | notes |
|---|---|---|
| task_id | INTEGER PK, identity | |
| event_id | INTEGER, FK → `events(event_id)` ON DELETE CASCADE | |
| title | TEXT NOT NULL | |
| status | TEXT NOT NULL DEFAULT 'todo' | `todo` \| `in_progress` \| `done` |
| needs_help | BOOLEAN NOT NULL DEFAULT false | |
| sort_order | INTEGER NOT NULL DEFAULT 0 | position within its status column |
| created_at / updated_at | TIMESTAMPTZ | |

Index on `event_id`. No RLS changes — consistent with every other table in this schema (app connects via direct Postgres, not the Supabase client, so RLS isn't the access-control layer here).

## API / interface

All under `/operator/tasks`, inherits `requireAuth("operator")` from the parent router mount. Every mutation verifies the task's event belongs to `req.session.user.operator_id` (403 if not), same pattern as `attendance.model.js`.

- `GET /operator/tasks/event/:eventId` — list tasks for an event, ordered by status then sort_order.
- `POST /operator/tasks` — create `{ event_id, title }`, defaults status='todo', needs_help=false.
- `PATCH /operator/tasks/:taskId` — update `{ title?, status?, needs_help? }`.
- `PATCH /operator/tasks/reorder` — bulk `{ updates: [{ task_id, status, sort_order }] }` for drag-and-drop persistence.
- `DELETE /operator/tasks/:taskId`.

## UI

`Events.vue` gets a "Logistics" tab (alongside the existing event detail content and the new "Volunteers" tab from the people-management feature). Inside it: `KanbanBoard.vue`, three `vuedraggable` lists (one per status), each task rendered as `TaskCard.vue` (title, needs-help toggle, delete "×"). A small inline text input + "Add" button at the top of the "To Do" column for creating tasks — no modal.

States:
- **Loading:** simple spinner/skeleton while tasks fetch on tab open / event change.
- **Empty:** "No tasks yet" placeholder in each empty column.
- **Error:** inline error message on failed fetch/mutation (reuse the toast pattern already used elsewhere, e.g. `useToast()` / `showError`).

## AI behavior

Not applicable — no AI in this pass (see PLAN.md Phase 2, deferred).
