import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";
import { rankByMatch } from "../../utils/matching.js";
import { getMatchBlurb } from "../../utils/matchBlurb.js";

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

  const [event] = await sql`
    SELECT title, start_ts, skills_needed, languages_needed
    FROM events WHERE event_id = ${event_id}
  `;

  const rows = await sql`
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
      v.languages,
      v.availability,
      (
        SELECT COUNT(*)::int
        FROM volunteer_assignments va2
        JOIN events e2 ON e2.event_id = va2.event_id
        LEFT JOIN certificates c2
          ON c2.volunteer_id = va2.volunteer_id AND c2.event_id = va2.event_id
        WHERE va2.volunteer_id = v.volunteer_id
          AND va2.status = 'completed'
          AND e2.end_ts < NOW()
          AND c2.certificate_id IS NULL
      ) AS no_show_count
    FROM volunteer_assignments va
    JOIN volunteers v ON v.volunteer_id = va.volunteer_id
    WHERE va.event_id = ${event_id}
    ORDER BY va.assigned_at ASC;
  `;

  // "Role" for a volunteer isn't a separate field anyone fills in — it's
  // whichever Kanban tasks they're currently "in charge of" for this event.
  // Prefer each task's short role tag when set, fall back to its title.
  const taskAssignments = await sql`
    SELECT assigned_volunteer_id, title, role
    FROM event_tasks
    WHERE event_id = ${event_id} AND assigned_volunteer_id IS NOT NULL
  `;
  const rolesByVolunteer = {};
  for (const t of taskAssignments) {
    (rolesByVolunteer[t.assigned_volunteer_id] ??= []).push(t.role || t.title);
  }
  const rowsWithRoles = rows.map((r) => ({ ...r, roles: rolesByVolunteer[r.volunteer_id] || [] }));

  const ranked = rankByMatch(rowsWithRoles, event ?? {});

  // AI blurb is best-effort and only generated for the single top-ranked
  // volunteer, so a slow/missing OpenAI call never blocks the rest of the list.
  if (ranked[0] && event) {
    ranked[0].ai_blurb = await getMatchBlurb({
      volunteer: ranked[0],
      event: { ...event, match_score: ranked[0].match_score },
    });
  }

  return ranked;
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
