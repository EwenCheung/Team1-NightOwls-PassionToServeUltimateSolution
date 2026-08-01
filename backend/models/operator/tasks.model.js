import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";
import { generateTasks as callAI } from "../../utils/generateTasks.js";

// Arbitrary namespace for the two-key form of pg_advisory_xact_lock, so task
// generation locks can't collide with an advisory lock taken anywhere else.
const TASK_GEN_LOCK_CLASS = 4711;

// Normalises a task title for duplicate detection. Case, surrounding and
// internal whitespace runs, and trailing punctuation are all noise when
// deciding "is this the same task?". Paraphrases ("Book venue" vs "Reserve the
// hall") deliberately still count as different: a false negative costs the
// operator one delete, a false positive silently swallows real work.
const normaliseTitle = (t) =>
  String(t ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?,;:]+$/, "")
    .trim();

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
        SELECT et.*,
          CASE WHEN et.assigned_to_operator THEN o.name ELSE v.name END AS assignee_name
        FROM event_tasks et
        LEFT JOIN volunteers v ON v.volunteer_id = et.assigned_volunteer_id
        LEFT JOIN events e ON e.event_id = et.event_id
        LEFT JOIN operators o ON o.operator_id = e.operator_id AND et.assigned_to_operator
        WHERE et.event_id = ${eventID}
        ORDER BY et.status, et.sort_order`;

  // Who has put their name down for each task. This is the operator half of
  // the interest flow: volunteers offer, the operator picks. Attached to every
  // task rather than only unassigned ones so that un-assigning a task brings
  // the original list of willing people straight back, instead of the operator
  // having to ask again in WhatsApp — which is the pain point this whole board
  // exists to remove.
  const interests = await sql`
        SELECT ti.task_id, ti.volunteer_id, ti.created_at, v.name AS volunteer_name
        FROM task_interests ti
        JOIN volunteers v ON v.volunteer_id = ti.volunteer_id
        JOIN event_tasks et ON et.task_id = ti.task_id
        WHERE et.event_id = ${eventID}
        ORDER BY ti.created_at`;

  const byTask = {};
  for (const i of interests) {
    (byTask[i.task_id] ??= []).push({
      volunteer_id: i.volunteer_id,
      volunteer_name: i.volunteer_name,
      created_at: i.created_at,
    });
  }

  return response.map((t) => ({ ...t, interested: byTask[t.task_id] ?? [] }));
};

export const createTask = async (eventID, operatorID, title, { description = null, role = null } = {}) => {
  await assertOwnsEvent(eventID, operatorID);

  const [{ maxOrder }] = await sql`
        SELECT COALESCE(MAX(sort_order), -1) AS "maxOrder"
        FROM event_tasks
        WHERE event_id = ${eventID} AND status = 'todo'`;

  const response = await sql`
        INSERT INTO event_tasks (event_id, title, description, role, sort_order)
        VALUES (${eventID}, ${title}, ${description}, ${role}, ${maxOrder + 1})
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

export const updateTask = async (taskID, operatorID, { title, description, role, status, needs_help, assigned_volunteer_id, assigned_to_operator }) => {
  const eventID = await getTaskEventID(taskID);
  await assertOwnsEvent(eventID, operatorID);

  const setClauses = [];
  const params = [];

  if (title !== undefined) {
    setClauses.push(`title = $${params.length + 1}`);
    params.push(title);
  }
  if (description !== undefined) {
    setClauses.push(`description = $${params.length + 1}`);
    params.push(description);
  }
  if (role !== undefined) {
    setClauses.push(`role = $${params.length + 1}`);
    params.push(role);
  }
  if (status !== undefined) {
    setClauses.push(`status = $${params.length + 1}`);
    params.push(status);
  }
  if (needs_help !== undefined) {
    setClauses.push(`needs_help = $${params.length + 1}`);
    params.push(needs_help);
  }

  // Assignment is mutually exclusive: assigning a volunteer clears the
  // operator flag, and self-assigning to the operator clears the volunteer.
  if (assigned_volunteer_id !== undefined) {
    setClauses.push(`assigned_volunteer_id = $${params.length + 1}`);
    params.push(assigned_volunteer_id);
    setClauses.push(`assigned_to_operator = false`);
  } else if (assigned_to_operator !== undefined) {
    setClauses.push(`assigned_to_operator = $${params.length + 1}`);
    params.push(assigned_to_operator);
    if (assigned_to_operator) {
      setClauses.push(`assigned_volunteer_id = NULL`);
    }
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
  const row = result?.rows ? result.rows[0] : Array.isArray(result) ? result[0] : null;
  if (!row) return row;

  let assignee_name = null;
  if (row.assigned_to_operator) {
    const [op] = await sql`SELECT name FROM operators WHERE operator_id = ${operatorID}`;
    assignee_name = op?.name ?? null;
  } else if (row.assigned_volunteer_id) {
    const [v] = await sql`SELECT name FROM volunteers WHERE volunteer_id = ${row.assigned_volunteer_id}`;
    assignee_name = v?.name ?? null;
  }
  return { ...row, assignee_name };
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

export const generateTasks = async (eventID, operatorID) => {
  await assertOwnsEvent(eventID, operatorID);

  const [event] = await sql`SELECT title, description, category FROM events WHERE event_id = ${eventID}`;
  if (!event) throw new HttpError(404, "No such event");

  // Best-effort snapshot for the prompt, so a second press asks the model to
  // fill gaps rather than restate the board. Authoritative de-duplication
  // happens under the lock below — this read only improves the model's input.
  const priorTitles = (
    await sql`SELECT title FROM event_tasks WHERE event_id = ${eventID}`
  ).map((r) => r.title);

  const drafts = await callAI({
    title: event.title,
    description: event.description,
    category: event.category,
    existingTitles: priorTitles,
  });
  if (drafts.length === 0) throw new HttpError(502, "AI didn't return any tasks — try again");

  // Read-existing → filter → insert has to be atomic, otherwise two clicks
  // racing each other (double-click, second tab, retry after a slow response)
  // both read the same board and both insert a full set. The AI call is
  // deliberately left outside the transaction: it can take 15s, and holding a
  // pooled connection open that long is worse than the duplicate work two
  // racing requests do before one of them gets filtered away here.
  return sql.begin(async (tx) => {
    await tx`SELECT pg_advisory_xact_lock(${TASK_GEN_LOCK_CLASS}, ${eventID})`;

    const existing = await tx`SELECT title FROM event_tasks WHERE event_id = ${eventID}`;
    const seen = new Set(existing.map((r) => normaliseTitle(r.title)));

    // Filters repeats of what's on the board and repeats within the model's
    // own response.
    const fresh = [];
    for (const draft of drafts) {
      const key = normaliseTitle(draft.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      fresh.push(draft);
    }

    // An empty result here is a success, not a failure: it means everything
    // the model suggested is already covered, which is exactly what pressing
    // Generate a second time should do. The caller distinguishes this from a
    // broken AI call (which threw above) by the empty array.
    if (fresh.length === 0) return [];

    const [{ maxOrder }] = await tx`
          SELECT COALESCE(MAX(sort_order), -1) AS "maxOrder"
          FROM event_tasks
          WHERE event_id = ${eventID} AND status = 'todo'`;

    const created = [];
    for (let i = 0; i < fresh.length; i++) {
      const { title, role, description } = fresh[i];
      const [row] = await tx`
            INSERT INTO event_tasks (event_id, title, description, role, sort_order)
            VALUES (${eventID}, ${title}, ${description}, ${role}, ${maxOrder + 1 + i})
            RETURNING *`;
      created.push(row);
    }
    return created;
  });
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
