# Volunteer Task Interest — Implemented

## What this is

Volunteers no longer take tasks off the board themselves. On any unassigned task they press **I'm interested**, and the operator sees who offered and picks one. This replaced the old **I'll do it** button, which self-assigned first-come-first-served.

Two things changed as a result:

- A task nobody has been assigned is now **open to every volunteer on the event**, not just ones the operator ticked `needs_help`. That flag is now only a red "Help needed" highlight.
- The AI match score finally does something. It sorts the people who offered, so the operator picks with fit information in front of them instead of finding out first-come order.

## How it flows

```mermaid
sequenceDiagram
    actor V as Volunteer
    participant VB as My Shifts board
    participant API as Backend
    participant DB as task_interests
    participant OB as Operator board
    actor O as Operator

    V->>VB: taps "I'm interested"
    VB->>API: POST /volunteer/tasks/:id/interest
    API->>API: on this event? task still unassigned?
    API->>DB: INSERT (task_id, volunteer_id)
    API-->>VB: 201 → "✓ Interest sent"

    O->>OB: opens Logistics board
    OB->>API: GET /operator/tasks/event/:id
    API->>DB: who offered, per task
    API-->>OB: tasks + interested[], ranked by match
    O->>OB: presses Assign on one of them
    OB->>API: PATCH /operator/tasks/:id {assigned_volunteer_id}
    API-->>OB: assigned

    V->>VB: reopens — task is now theirs, draggable
```

The volunteer never writes to `event_tasks`. Interest lives in its own table and confers nothing over the task; only the operator's `PATCH` assigns.

## Where the code is

| Area | File |
| --- | --- |
| Table | `migration_task_interests.sql`, folded into `database.sql` |
| Volunteer model | `backend/models/volunteer/tasks.model.js` — `expressInterest`, `withdrawInterest` |
| Volunteer board data | `backend/models/volunteer/shifts.model.js` — three-way bucketing |
| Volunteer routes | `backend/routes/volunteer/tasks.route.js` — `POST`/`DELETE /:taskId/interest` |
| Operator model | `backend/models/operator/tasks.model.js` — `listForEvent` attaches `interested[]` |
| Volunteer UI | `frontend/src/components/Kanban/VolunteerKanban.vue`, `pages/Volunteer/MyShifts.vue` |
| Operator UI | `frontend/src/components/Kanban/TaskCard.vue`, `TaskDetailModal.vue` |
| Shared ranking | `frontend/src/composables/useVolunteerMatch.js` — offers sort above non-offers |

## Things worth knowing before you build on it

**A volunteer's board splits every task three ways** — `mine` (assigned to them, draggable), `open` (unassigned and not the operator's, offerable), `locked` (someone else holds it, padlock). The padlock now means exactly one thing: *someone else is doing this*. It used to also appear on unassigned tasks, which read as "nobody has this and you can't have it".

**`GET /volunteer/shifts` renamed `help_tasks` → `open_tasks`** and added `interest_count` / `interested` to every task row. Anything reading the old key breaks.

**Interest rows survive assignment.** Picking someone doesn't delete the other offers, so un-assigning brings the shortlist straight back. They only disappear with the task or the volunteer (`ON DELETE CASCADE`).

**Both races are handled in the write, not by a read first.** The `INSERT` carries `WHERE EXISTS (task still unassigned)`, so an operator assigning at the same moment wins and the volunteer gets a `409`; the client re-reads rather than guessing who took it. A double-tap hits `ON CONFLICT DO NOTHING` and is then re-read to tell "already yours" (success, idempotent) from "just got assigned" (`409`).

**A real offer outranks the AI suggestion in the UI.** The `AI suggestion:` line on an unassigned task only renders when nobody has offered. That's deliberate — a guess shouldn't sit above a volunteer who actually put their name down.

## Verified

Model level, 18 checks: offer, idempotent double-tap, operator-held refused (`409`), non-member refused (`403`), unknown task (`404`), board bucketing, interest counts, operator's `interested[]`, withdraw, idempotent double-withdraw, and the pre-existing status-drag guard still passing.

Playwright, both roles against a throwaway event (since removed):

- volunteer offers → `✓ Interest sent`, count increments, row in DB
- withdraw → row deleted, button returns
- volunteer drags own card → persists; drags an operator-held card → refused, no write
- operator board shows `1 volunteered: Dev Volunteer`; detail modal lists them with score pill and **Assign**
- assigning → task becomes the volunteer's, their shift roles update, interest row kept
- stale card whose task was assigned elsewhere mid-session → `409`, board re-reads and re-renders it locked with the new assignee's name

No console errors on either role.

## Not built

No notification when a volunteer is assigned — they find out next time they open My Shifts. No notification to the operator that offers arrived. Both are follow-ups that belong with the announcements work.
