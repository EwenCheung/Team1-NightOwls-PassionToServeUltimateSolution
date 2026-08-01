import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

const VALID_STATUSES = ['todo', 'in_progress', 'done'];

// /volunteer/* is already gated to the volunteer role at the mount point in
// index.js, but that only proves *a* volunteer is calling — not that it's
// their event or their task. These two guards are the per-object half, and
// mirror assertOwnsEvent on the operator side.

// Proves the caller is actually on this event before they can see or act on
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

// Registers "I'd like to do this" on an unassigned task. Deliberately does not
// touch event_tasks: interest confers nothing over the task itself, it only
// tells the operator who's willing. The operator assigns.
//
// This replaced self-claiming; see docs/feature/volunteer-task-interest/PLAN.md.
//
// The task's availability is re-checked inside the INSERT's WHERE rather than
// trusted from getTask above, so an operator assigning the task at the same
// instant wins the race — a volunteer can't register interest in work that
// stopped being open a millisecond ago.
export const expressInterest = async (taskID, volunteerID) => {
  const task = await getTask(taskID);
  await assertAssignedToEvent(volunteerID, task.event_id);

  const [row] = await sql`
    INSERT INTO task_interests (task_id, volunteer_id)
    SELECT ${taskID}, ${volunteerID}
    WHERE EXISTS (
      SELECT 1 FROM event_tasks
      WHERE task_id = ${taskID}
        AND assigned_volunteer_id IS NULL
        AND assigned_to_operator = false
    )
    ON CONFLICT (task_id, volunteer_id) DO NOTHING
    RETURNING *`;

  if (row) return row;

  // No row came back for one of two very different reasons: the task got
  // assigned (a real conflict), or this volunteer had already registered
  // interest (harmless). Only the first is an error — a double-tap should be
  // idempotent, not a failure the volunteer has to interpret.
  const [existing] = await sql`
    SELECT task_id, volunteer_id, created_at FROM task_interests
    WHERE task_id = ${taskID} AND volunteer_id = ${volunteerID}`;

  if (existing) return existing;

  throw new HttpError(409, "That task has just been assigned to someone");
};

// Withdrawing is unconditional: a volunteer may always take their own name off
// a task, including after it's been assigned to someone else (at which point
// the row is stale anyway). Absent rows are a no-op rather than a 404 — the
// end state the caller wanted is already true.
export const withdrawInterest = async (taskID, volunteerID) => {
  const task = await getTask(taskID);
  await assertAssignedToEvent(volunteerID, task.event_id);

  const [removed] = await sql`
    DELETE FROM task_interests
    WHERE task_id = ${taskID} AND volunteer_id = ${volunteerID}
    RETURNING *`;

  return removed ?? { task_id: taskID, volunteer_id: volunteerID };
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
