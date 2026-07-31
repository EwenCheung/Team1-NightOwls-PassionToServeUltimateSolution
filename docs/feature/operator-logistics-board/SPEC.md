# Operator Logistics Kanban Board — Spec

## Scope

**In:** per-event task board, manual create/edit/delete/reorder/move-status, a manual "needs help" flag per task, task assignment to a specific volunteer with an AI match score (built in a later pass — see `docs/feature/ai-role-matching/`), a `description` + `role` tag per task, a task detail modal, and an AI "Generate tasks with AI" button.

**Out (explicitly, not a gap-fill target for this pass):** due dates/reminders, checklists, attachments, a comment/activity log (full Trello parity isn't a named pain point here), cross-event task views.

## Data model

Table `public.event_tasks`:

| column | type | notes |
|---|---|---|
| task_id | INTEGER PK, identity | |
| event_id | INTEGER, FK → `events(event_id)` ON DELETE CASCADE | |
| title | TEXT NOT NULL | |
| description | TEXT | nullable, optional detail shown in the task modal |
| role | TEXT | nullable, short categorical tag (e.g. "Photography") — separate from `title`, used as the primary signal for the AI match score and shown in People Management |
| status | TEXT NOT NULL DEFAULT 'todo' | `todo` \| `in_progress` \| `done` |
| needs_help | BOOLEAN NOT NULL DEFAULT false | |
| sort_order | INTEGER NOT NULL DEFAULT 0 | position within its status column |
| assigned_volunteer_id | INTEGER, FK → `volunteers(volunteer_id)` ON DELETE SET NULL | |
| created_at / updated_at | TIMESTAMPTZ | |

Index on `event_id`. No RLS changes — consistent with every other table in this schema (app connects via direct Postgres, not the Supabase client, so RLS isn't the access-control layer here).

## API / interface

All under `/operator/tasks`, inherits `requireAuth("operator")` from the parent router mount. Every mutation verifies the task's event belongs to `req.session.user.operator_id` (403 if not), same pattern as `attendance.model.js`.

- `GET /operator/tasks/event/:eventId` — list tasks for an event, ordered by status then sort_order.
- `POST /operator/tasks` — create `{ event_id, title, description?, role? }`, defaults status='todo', needs_help=false.
- `PATCH /operator/tasks/:taskId` — update `{ title?, description?, role?, status?, needs_help?, assigned_volunteer_id? }`.
- `PATCH /operator/tasks/reorder` — bulk `{ updates: [{ task_id, status, sort_order }] }` for drag-and-drop persistence.
- `DELETE /operator/tasks/:taskId`.
- `POST /operator/tasks/generate` — `{ event_id }` → calls OpenAI with the event's title/description, returns and persists an array of drafted `{ title, role, description }` tasks appended to the To Do column. 500 with a clear error message if the call fails (no key, timeout, bad response) — this is a direct user action, not best-effort background enrichment, so it must tell the operator it failed rather than silently doing nothing.

## UI

`Events.vue` has a "Logistics" tab. Inside it: `KanbanBoard.vue`, three `vuedraggable` lists (one per status), each task rendered as a compact `TaskCard.vue` (title, role tag if set, assignee summary line, needs-help toggle, delete "×", a "View details" link). Clicking "View details" opens `TaskDetailModal.vue`: editable title/role/description, the full ranked assignee picker (moved here from the card front — see `ai-role-matching/SPEC.md` for how scoring/tooltips work), needs-help toggle. A small inline text input + "Add" button at the top of the "To Do" column stays for quick manual task creation — no modal needed for that path. A "Generate tasks with AI" button sits above the board; while generating it shows a loading state, and drafted tasks land in To Do clearly labeled as AI-generated (per `CLAUDE.md`'s convention) but otherwise behave like any other task — fully editable, no approval gate.

States:
- **Loading:** simple spinner/skeleton while tasks fetch on tab open / event change; separate loading state on the "Generate tasks with AI" button so the rest of the board stays usable while it runs.
- **Empty:** "No tasks yet" placeholder in each empty column.
- **Error:** inline error message on failed fetch/mutation (reuse the toast pattern already used elsewhere, e.g. `useToast()` / `showError`); AI generation failure shows a specific toast ("Couldn't generate tasks — try again") rather than failing silently.

## AI behavior

- **Inputs:** event `title` + `description` + `category` (optional field on `events`, selected on the event form). `category` is shared with the beneficiary side (`beneficiaries.interests`/`activity_tags` — see `docs/feature/event-interest-matching-NOTES.md`): `computer_literacy` | `language_literacy` | `financial_literacy` | `sports_fitness` | `health_wellness` | `social_activities` | `arts_creativity` | `distribution` (the last has no beneficiary-interest equivalent — it's a logistics/service type, not something anyone picks as an interest). `backend/utils/generateTasks.js` maps several values onto the same operational playbook (e.g. all three literacy tracks → skill_enhancement) via `CATEGORY_TO_PLAYBOOK`; when set to a value with a playbook, the prompt includes Passion to Serve's actual workflow for that event type — taken verbatim from the org's "Event Use Cases / Avenues for Automation" doc — with real stakeholders and channels (WhatsApp/email/notice boards/social media/giving.sg), structured Planning → Execution → Post-execution. Unset, or a category with no playbook mapping (`social_activities`, `arts_creativity`), falls back to a generic logistics-checklist prompt.
- **Outputs:** array of `{ title, role, description }`, capped at 10 per generation.
- **Fallback:** any failure (no `OPENAI_API_KEY`, bad JSON, timeout, non-200) surfaces as an error toast; nothing is inserted. Unlike the match-score blurb, this isn't best-effort background enrichment — it's a direct user action, so the operator needs to know it didn't work rather than getting silence.
- **Human confirmation:** generated tasks are inserted directly (not held in a "pending" state) because nothing about creating a task is irreversible — the operator can edit or delete any of them immediately, identically to a manually-typed task. Visibly labeled as AI-generated per `CLAUDE.md`'s convention, but does not require a separate accept/reject step before it's usable.
