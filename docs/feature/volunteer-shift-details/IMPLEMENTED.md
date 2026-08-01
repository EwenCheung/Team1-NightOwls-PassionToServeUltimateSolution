# Volunteer Shift Details — Implemented

## What exists

Volunteers can open any active assignment from **My Shifts** to see the event details and the real Kanban work attached to it. The modal separates the board into:

- **My tasks** — work assigned to the signed-in volunteer, with a completion checkbox.
- **Needs help** — unassigned tasks explicitly flagged by the operator, which the volunteer can claim.
- **Rest of the board** — a collapsed, read-only view of all remaining event tasks and assignees.

The shift card summarizes task-derived role tags when available, otherwise its assigned-task and completion counts. The operator Kanban states that signed-up volunteers can see its tasks.

## How it works

```mermaid
flowchart LR
    O["Operator Kanban"] -->|stores event work| T["event_tasks"]
    T -->|group by event and ownership| S["GET /volunteer/shifts"]
    S --> M["Volunteer shift detail"]
    M -->|claim an open needs-help task| C["PATCH /volunteer/tasks/:id/claim"]
    M -->|complete or reopen own task| U["PATCH /volunteer/tasks/:id/status"]
    C --> T
    U --> T
```

All volunteer task access remains behind the volunteer role gate. Claims require an active assignment to the task's event and use a conditional update so only one simultaneous claimant succeeds. Status changes require both an active event assignment and current task ownership; ownership is checked again in the update to prevent stale-authority writes during a concurrent reassignment.

No database migration was needed. The feature uses the existing `volunteer_assignments` and `event_tasks` fields.

## Integration notes

The merge with `main` preserved both independently added behaviors:

- PR #12's confirmation and server-side de-duplication for repeated AI task generation.
- PR #13's volunteer announcements route and navigation.

The only textual conflict was the volunteer role router, where both the announcements and tasks sub-routes are now mounted.

## Verification

- Backend Node test suite.
- Frontend Vitest suite and production build.
- HTTP authorization and validation checks for claim/status endpoints.
- Playwright pass covering the volunteer shift modal, task claim, completion/undo, board visibility, and the operator Kanban notice/regression.
