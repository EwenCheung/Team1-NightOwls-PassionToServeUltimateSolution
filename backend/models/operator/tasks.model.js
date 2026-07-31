import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);
import { HttpError } from "../../helpers/HttpError.js";

async function assertOwnsEvent(eventID, operatorID) {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
}

export const listForEvent = async (eventID, operatorID) => {
  await assertOwnsEvent(eventID, operatorID);

  const response = await sql`
        SELECT * FROM event_tasks
        WHERE event_id = ${eventID}
        ORDER BY status, sort_order`;
  return response;
};

export const createTask = async (eventID, operatorID, title) => {
  await assertOwnsEvent(eventID, operatorID);

  const [{ maxOrder }] = await sql`
        SELECT COALESCE(MAX(sort_order), -1) AS "maxOrder"
        FROM event_tasks
        WHERE event_id = ${eventID} AND status = 'todo'`;

  const response = await sql`
        INSERT INTO event_tasks (event_id, title, sort_order)
        VALUES (${eventID}, ${title}, ${maxOrder + 1})
        RETURNING *`;
  return response[0];
};

async function getTaskEventID(taskID) {
  const task = await sql`
        SELECT event_id FROM event_tasks
        WHERE task_id = ${taskID}`;

  if (!task[0]) {
    throw new HttpError(404, "No such task");
  }

  return task[0].event_id;
}

export const updateTask = async (taskID, operatorID, { title, status, needs_help }) => {
  const eventID = await getTaskEventID(taskID);
  await assertOwnsEvent(eventID, operatorID);

  const setClauses = [];
  const params = [];

  if (title !== undefined) {
    setClauses.push(`title = $${params.length + 1}`);
    params.push(title);
  }
  if (status !== undefined) {
    setClauses.push(`status = $${params.length + 1}`);
    params.push(status);
  }
  if (needs_help !== undefined) {
    setClauses.push(`needs_help = $${params.length + 1}`);
    params.push(needs_help);
  }

  if (setClauses.length === 0) {
    throw new HttpError(400, "No valid fields to update");
  }

  setClauses.push("updated_at = NOW()");
  params.push(taskID);

  const sqlText = `
        UPDATE event_tasks
        SET ${setClauses.join(", ")}
        WHERE task_id = $${params.length}
        RETURNING *`;

  const result = await sql.unsafe(sqlText, params);
  return result?.rows ? result.rows[0] : Array.isArray(result) ? result[0] : null;
};

export const reorderTasks = async (operatorID, updates) => {
  if (!Array.isArray(updates) || updates.length === 0) {
    throw new HttpError(400, "No task updates provided");
  }

  const results = [];
  for (const { task_id, status, sort_order } of updates) {
    const eventID = await getTaskEventID(task_id);
    await assertOwnsEvent(eventID, operatorID);

    const [updated] = await sql`
          UPDATE event_tasks
          SET status = ${status}, sort_order = ${sort_order}, updated_at = NOW()
          WHERE task_id = ${task_id}
          RETURNING *`;
    results.push(updated);
  }
  return results;
};

export const deleteTask = async (taskID, operatorID) => {
  const eventID = await getTaskEventID(taskID);
  await assertOwnsEvent(eventID, operatorID);

  const [deleted] = await sql`
        DELETE FROM event_tasks
        WHERE task_id = ${taskID}
        RETURNING *`;
  return deleted;
};
