import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);
import { HttpError } from "../../helpers/HttpError.js";

async function assertOwnsEvent(event_id, operatorID) {
  const event = await sql`
    SELECT operator_id FROM events
    WHERE event_id = ${event_id}
  `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
}

async function getAssignmentEventID(assignment_id) {
  const assignment = await sql`
    SELECT event_id FROM volunteer_assignments
    WHERE assignment_id = ${assignment_id}
  `;

  if (!assignment[0]) {
    throw new HttpError(404, "Assignment not found");
  }

  return assignment[0].event_id;
}

export const listForEvent = async (event_id, operatorID) => {
  await assertOwnsEvent(event_id, operatorID);

  return sql`
    SELECT
      va.assignment_id,
      va.volunteer_id,
      va.status,
      va.role,
      va.assigned_at,
      va.updated_at,
      v.name  AS volunteer_name,
      v.phone AS volunteer_phone,
      v.email AS volunteer_email,
      v.skills,
      v.languages
    FROM volunteer_assignments va
    JOIN volunteers v ON v.volunteer_id = va.volunteer_id
    WHERE va.event_id = ${event_id}
    ORDER BY va.assigned_at ASC;
  `;
};

export const updateAssignment = async (assignment_id, operatorID, { role, status }) => {
  const event_id = await getAssignmentEventID(assignment_id);
  await assertOwnsEvent(event_id, operatorID);

  const setClauses = [];
  const params = [];

  if (role !== undefined) {
    setClauses.push(`role = $${params.length + 1}`);
    params.push(role);
  }
  if (status !== undefined) {
    setClauses.push(`status = $${params.length + 1}`);
    params.push(status);
  }
  if (setClauses.length === 0) throw new HttpError(400, "No fields to update");

  setClauses.push("updated_at = NOW()");
  params.push(assignment_id);

  const sqlText = `
    UPDATE volunteer_assignments
    SET ${setClauses.join(", ")}
    WHERE assignment_id = $${params.length}
    RETURNING *;
  `;
  const result = await sql.unsafe(sqlText, params);
  return result?.rows ? result.rows[0] : Array.isArray(result) ? result[0] : null;
};

export const deleteAssignment = async (assignment_id, operatorID) => {
  const event_id = await getAssignmentEventID(assignment_id);
  await assertOwnsEvent(event_id, operatorID);

  const [deleted] = await sql`
    DELETE FROM volunteer_assignments
    WHERE assignment_id = ${assignment_id}
    RETURNING *;
  `;
  return deleted || null;
};
