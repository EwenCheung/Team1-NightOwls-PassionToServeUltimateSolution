# Volunteer Task Interest — Spec

## Scope

**In**
- `task_interests` table.
- Volunteer: register / withdraw interest in an unassigned task on an event they're on.
- Volunteer board re-bucketed to `mine` / `open` / `locked`.
- Operator: see who offered for each task, ranked, and assign one of them.
- Removal of the self-claim endpoint, model function, and UI.

**Out**
- Notifying a volunteer that they were assigned (see PLAN open questions).
- Notifying an operator that offers arrived.
- Free-text notes on an offer.
- Any change to how the match score itself is computed.
- Per-task privacy — settled in `volunteer-shift-details/PLAN.md`, unchanged here.

## Data model

```sql
CREATE TABLE public.task_interests (
    task_id      INTEGER NOT NULL REFERENCES event_tasks(task_id)   ON DELETE CASCADE,
    volunteer_id INTEGER NOT NULL REFERENCES volunteers(volunteer_id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (task_id, volunteer_id)
);
```

The composite PK *is* the uniqueness rule — interest is binary, so a volunteer either appears against a task or doesn't. No status column: an offer that's been acted on is expressed by `event_tasks.assigned_volunteer_id`, not by a second state machine here.

Migration: `migration_task_interests.sql` (idempotent), also folded into `database.sql`.

## API

### Volunteer

| Method | Path | Success | Body |
| --- | --- | --- | --- |
| `POST` | `/volunteer/tasks/:taskId/interest` | `201` | interest row |
| `DELETE` | `/volunteer/tasks/:taskId/interest` | `200` | removed row |

Errors, both endpoints:

| Code | When |
| --- | --- |
| `400` | `:taskId` isn't a positive integer |
| `403` | caller has no `pending`/`confirmed` assignment on the task's event |
| `404` | no such task |
| `409` | (POST only) task is already assigned to a volunteer or the operator |

`GET /volunteer/shifts` changes shape:

- `help_tasks` → **`open_tasks`** — every task on the event with no assignee and `assigned_to_operator = false`, not just `needs_help` ones.
- every task row gains `interest_count` (integer) and `interested` (boolean, "did *I* offer").

### Operator

`GET /operator/tasks/event/:eventId` — each task gains:

```js
interested: [{ volunteer_id, volunteer_name, created_at }]  // oldest offer first
```

Present on every task, including assigned ones. Absent (`undefined`) on the response of `POST /operator/tasks` — the client defaults it to `[]`.

Assignment itself is unchanged: `PATCH /operator/tasks/:taskId` with `assigned_volunteer_id`.

## Concurrency

Two races matter, both resolved in the write rather than by a preceding read.

**Volunteer offers while the operator assigns.** The `INSERT` carries its own `WHERE EXISTS (task still unassigned)`, so a task that stopped being open loses the race and the volunteer gets `409`. The client re-reads rather than patching locally, because it can't know who won.

**Same volunteer double-taps.** `ON CONFLICT (task_id, volunteer_id) DO NOTHING`, then a follow-up read distinguishes "already yours" (return it, `201`, idempotent) from "task got assigned" (`409`). A double-tap must never surface as an error.

Withdrawing is unconditional and idempotent — removing a row that isn't there returns success, since the end state the caller asked for is already true.

## UI states

### Volunteer board (`VolunteerKanban.vue`)

| Kind | Condition | Looks like | Can do |
| --- | --- | --- | --- |
| `mine` | assigned to me | purple ring, "You" | drag between columns |
| `open` | unassigned, not operator's | dashed border | offer / withdraw |
| `locked` | held by another volunteer or the operator | padlock, dimmed, assignee name | nothing |

On an `open` card: `I'm interested` → `✓ Interest sent` + `Withdraw`. Also shows `N interested` when > 0, and a red `Help needed` pill when `needs_help`.

The padlock now means only one thing — *someone else is doing this* — which is what fixes the "locked and unassigned" state that prompted the feature.

Optimistic on both actions, rolled back on failure. `409` on offer triggers a full re-read of `/volunteer/shifts`, re-pointing the open modal at the fresh object.

### Operator board

- **`TaskCard.vue`** — unassigned task with offers shows `N volunteered: name, name`. This takes precedence over the AI top-pick line, which only renders when nobody has offered: a real offer beats a guess.
- **`TaskDetailModal.vue`** — `Volunteered for this task (N)` section, each row with match-score pill and an `Assign` button; the assigned one reads `Assigned` instead. Section stays visible after assignment so the choice can be changed.
- **Both pickers** — volunteers who offered sort above everyone else regardless of score, with a `volunteered` pill; score orders within each group. Implemented once in `rankVolunteersForTask`.

## AI labelling

Unchanged and still required: the top-pick line stays labelled `AI suggestion:`. Interest lists are user-generated, not AI output, and are deliberately *not* labelled as AI — showing them above the AI line is the point.

Nothing here auto-executes: registering interest changes no assignment, and assignment remains an explicit operator action.
