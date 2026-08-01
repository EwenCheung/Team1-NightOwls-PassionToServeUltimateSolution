import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

const VALID_STATUSES = ['todo', 'in_progress', 'done'];

// /volunteer/* is already gated to the volunteer role at the mount point in
// index.js, but that only proves *a* volunteer is calling — not that it's
// their event or their task. These two guards are the per-object half, and
// mirror assertOwnsEvent on the operator side.

// Proves the caller is actually on this event before they can see or claim
// anything attached to it. 'completed'/'cancelled' assignments are excluded:
// a finished or dropped assignment shouldn't let you keep picking up work.
async function assertAssignedToEvent(volunteerID, eventID) {
  const [assignment] = await sql`
    SELECT assignment_id FROM volunteer_assignments
    WHERE volunteer_id = ${volunteerID}
      AND event_id = ${eventID}
      AND status IN ('pending', 'confirmed')`;

  if (!assignment) {
    throw new HttpError(403, "You're not assigned to this event");
  }
}

async function getTask(taskID) {
  const [task] = await sql`
    SELECT task_id, event_id, status, needs_help, assigned_volunteer_id, assigned_to_operator
    FROM event_tasks
    WHERE task_id = ${taskID}`;

  if (!task) {
    throw new HttpError(404, "No such task");
  }

  return task;
}

// Claims an unassigned task that's been flagged as needing help.
//
// The guard conditions live in the UPDATE's WHERE clause rather than in a
// separate SELECT-then-write, which makes the claim atomic: two volunteers
// tapping Claim at the same instant can't both win, because the second
// UPDATE matches zero rows once the first has set assigned_volunteer_id.
// No lock needed. The loser gets a 409 and a real message instead of a
// silent no-op that leaves the task looking claimed on their screen.
export const claimTask = async (taskID, volunteerID) => {
  const task = await getTask(taskID);
  await assertAssignedToEvent(volunteerID, task.event_id);

  const [claimed] = await sql`
    UPDATE event_tasks
    SET assigned_volunteer_id = ${volunteerID}, updated_at = NOW()
    WHERE task_id = ${taskID}
      AND needs_help = true
      AND assigned_volunteer_id IS NULL
      AND assigned_to_operator = false
    RETURNING *`;

  if (!claimed) {
    throw new HttpError(409, "That task has already been taken");
  }

  return claimed;
};

// Lets a volunteer move their own task between columns — in practice ticking
// it done, and un-ticking it. Deliberately narrow: a volunteer can change
// status and nothing else, and only on a task already assigned to them.
export const updateTaskStatus = async (taskID, volunteerID, status) => {
  if (!VALID_STATUSES.includes(status)) {
    throw new HttpError(400, `status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  const task = await getTask(taskID);

  // Ownership alone is not enough: an operator may have completed or
  // cancelled the volunteer's event assignment without clearing every task.
  // In that state the volunteer must no longer be able to change the board.
  await assertAssignedToEvent(volunteerID, task.event_id);

  if (task.assigned_volunteer_id !== volunteerID) {
    throw new HttpError(403, "That task isn't assigned to you");
  }

  // Land at the end of the destination column, the same place a dragged card
  // would go, so this doesn't collide with the operator's ordering.
  const [{ maxOrder }] = await sql`
    SELECT COALESCE(MAX(sort_order), -1) AS "maxOrder"
    FROM event_tasks
    WHERE event_id = ${task.event_id} AND status = ${status}`;

  const [updated] = await sql`
    UPDATE event_tasks
    SET status = ${status}, sort_order = ${maxOrder + 1}, updated_at = NOW()
    WHERE task_id = ${taskID}
      AND assigned_volunteer_id = ${volunteerID}
    RETURNING *`;

  // Re-check ownership in the write itself. If an operator reassigned the
  // task after getTask() ran, this avoids applying a stale-authority update.
  if (!updated) {
    throw new HttpError(409, "That task assignment changed; refresh and try again");
  }

  return updated;
};
