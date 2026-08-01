# Volunteer Shift Details — Spec

## Scope

**In**

- A shift detail modal on **My Shifts**, opened by tapping a shift card.
- Full event context in that modal: poster, subheader, description, full date/time, location, organiser name + email.
- **My tasks** — the Kanban tasks assigned to this volunteer for that event, with title, role tag, description and status.
- **Open tasks needing help** — tasks on that event flagged `needs_help` that nobody holds yet.
- **The rest of the event's board**, read-only, collapsed by default — so a volunteer can see how the event is coming together without it competing with their own work.
- A volunteer can **claim** an open needs-help task, self-assigning it.
- A volunteer can **mark their own task done**, and undo that.
- The shift card's role line switches to real task-derived roles instead of `volunteer_assignments.role`.

**Out — explicitly, so it isn't re-litigated**

- **A per-task privacy flag.** Volunteers see every task on their event. See PLAN.md for why, and for the `is_private` design kept in reserve.
- **The operator's board component.** Volunteers get their own three-column board (`VolunteerKanban.vue`) rather than a permission-flagged `KanbanBoard.vue`, so the operator board never grows role logic it has to carry through every future change.
- **Editing task content.** No renaming, re-describing, deleting, or reordering. Claim and complete are the only writes.
- **Assigning other people.** A volunteer can only ever assign a task to themselves.
- **Un-claiming.** Once claimed, releasing a task is an operator action. Avoids claim/drop churn; revisit if it turns out to be needed.
- **Completed-shift history.** `getShifts` still filters to `pending`/`confirmed`. Tracked as an open question in PLAN.md, not fixed here.
- **Schema changes.** None. Every field needed already exists.

## Data model

**No migration.** The feature reads and writes columns that are already there:

| Table | Columns used | Written? |
| --- | --- | --- |
| `volunteer_assignments` | `volunteer_id`, `event_id`, `status` | no — read only, used to prove the volunteer belongs to the event |
| `event_tasks` | `task_id`, `event_id`, `title`, `description`, `role`, `status`, `needs_help`, `assigned_volunteer_id`, `assigned_to_operator`, `sort_order` | `assigned_volunteer_id`, `status`, `sort_order`, `updated_at` |
| `events` | `title`, `subheader`, `description`, `location`, `start_ts`, `end_ts`, `poster` | no |
| `operators` | `name`, `email` | no |

`volunteer_assignments.role` is **not deleted**. It stops being the source of the displayed role, but other surfaces still read it and removing a column is a separate, cross-team change. It becomes a manual label the operator may set; task-derived roles take precedence in the UI.

### Authorization

`/volunteer/*` is already gated by `requireAuth("volunteer")` at the mount point in `index.js`, so role checking is handled. Per-object authorization is **not**, and is the new surface here. Mirroring the operator side's `assertOwnsEvent`, the model applies two levels of checks:

- `assertAssignedToEvent(volunteerID, eventID)` — the volunteer holds a `pending` or `confirmed` assignment on that event. Required before seeing or claiming anything on it. Throws `403` otherwise.
- `assertAssignedToEvent(volunteerID, eventID)` plus task ownership — required to change a task's status. The final `UPDATE` also includes `assigned_volunteer_id = volunteerID`, preventing a stale-authority write if an operator reassigns the task concurrently.

A volunteer with no assignment on an event can reach none of this, even with a valid task id.

## API / interface

### `GET /volunteer/shifts` *(extended)*

Existing response, plus task groupings and summary fields per shift:

```jsonc
{
  "assignment_id": 12,
  "event_id": 2,
  "title": "Excel Workshop for All",
  "subheader": "...", "description": "...", "poster": "...",
  "location": "...", "start_ts": "...", "end_ts": "...",
  "operator_name": "...", "operator_email": "...",
  "status": "confirmed",
  "role": "General Helper",           // legacy field, retained

  "tasks": [                           // NEW — this volunteer's own tasks
    { "task_id": 31, "title": "Set up laptops", "role": "Logistics",
      "description": "...", "status": "todo", "needs_help": false }
  ],
  "help_tasks": [                      // NEW — open, unclaimed, needs_help
    { "task_id": 44, "title": "Photograph the session", "role": "Photography",
      "description": "...", "status": "todo" }
  ],
  "board_tasks": [                     // NEW — all remaining tasks, read-only
    { "task_id": 45, "title": "Confirm venue", "status": "done",
      "assignee_name": "Alex" }
  ],
  "roles": ["Logistics"],              // NEW — derived, drives the card's role line
  "tasks_done": 0                      // NEW — completed own-task count
}
```

`help_tasks` is filtered to `needs_help = true AND assigned_volunteer_id IS NULL AND assigned_to_operator = false`. `board_tasks` contains every task not already present in `tasks` or `help_tasks`, so the three groups are mutually exclusive and cover the event's full board.

All three task arrays come from **one extra query across all the volunteer's events**, grouped in JS — not a query per shift.

### `PATCH /volunteer/tasks/:taskId/claim`

Self-assigns an open needs-help task. Body: none.

Guarded by `assertAssignedToEvent`. The write is a **conditional update**, which makes it atomic without a lock:

```sql
UPDATE event_tasks
   SET assigned_volunteer_id = $volunteerID, updated_at = NOW()
 WHERE task_id = $taskID
   AND needs_help = true
   AND assigned_volunteer_id IS NULL
   AND assigned_to_operator = false
RETURNING *;
```

| Outcome | Response |
| --- | --- |
| claimed | `200` + the updated task |
| zero rows updated (someone else got it first, or it isn't claimable) | `409 { error: "That task has already been taken" }` |
| volunteer not assigned to the event | `403` |
| no such task | `404` |

The 409 matters: two volunteers tapping Claim at the same moment is exactly what happens in a demo, and the loser must get a real message rather than a silent no-op.

### `PATCH /volunteer/tasks/:taskId/status`

Body: `{ "status": "todo" | "in_progress" | "done" }`. Guarded by `assertOwnsTask`.

Rejects any value outside the enum with `400`. On moving to a new column the task is appended to the end of it — `sort_order = MAX(sort_order) + 1` within `(event_id, status)` — so it lands where a dragged card would and doesn't collide with the operator's ordering.

## UI

**`MyShifts.vue`** — cards become tappable (cursor, hover, `role="button"`, keyboard-activatable). The summary line renders task-derived `roles` when present, otherwise a task/done count, and shows “No tasks yet” when there are no assigned tasks.

**`ShiftDetailModal.vue`** (new) — follows the existing `TaskDetailModal` / `ConfirmUnregisterModal` shape: fixed overlay, backdrop click and `Escape` to close, `<script setup>`.

Sections: event header (poster, title, subheader, status pill) → when/where → organiser + email → **My tasks** → **Needs help** → collapsed, read-only **Rest of the board**.

| State | Behaviour |
| --- | --- |
| Loading | Modal opens instantly with data already in hand from the list response — no spinner needed. |
| No tasks assigned | *"No specific tasks assigned yet — your organiser will add them closer to the date."* Not an error. |
| No help tasks | Section hidden entirely rather than shown empty. |
| Claiming | Button shows a spinner and disables; on success the task moves from **Needs help** to **My tasks** in place, no refetch. |
| Claim lost (409) | Task is removed from **Needs help** with an info toast *"That task has already been taken."* — the list self-corrects rather than lying. |
| Marking done | Optimistic — the task's status flips immediately, reverts with an error toast if the request fails (same pattern as `toggleNeedsHelp` in `KanbanBoard.vue`). |
| Request fails | Error toast via `useToast`; modal stays open so the volunteer doesn't lose their place. |

Completion is by dragging a card between columns, the same gesture as the operator's board. Only the volunteer's own cards lift: the `:move` guard rejects the drag before it starts, so a locked card never appears to pick up and then snap back. The backend enforces the same rule independently, so a bypassed UI guard still fails with 403.

## AI behavior

None. This feature adds no AI calls.

It does **touch** an existing one: `needs_help` + unassigned drives the operator-side AI "top pick" volunteer suggestion in `TaskCard.vue`. A volunteer claiming a task makes it assigned, so it correctly drops out of that suggestion flow. Nothing to change — noted so the interaction isn't discovered as a surprise.
