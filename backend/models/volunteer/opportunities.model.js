import { sql } from '../../helpers/db.js';
import { computeMatchBreakdown } from "../../utils/matching.js";

export const listOpportunities = async (volunteer_id) => {
  const events = await sql`
    SELECT
      e.*,
      o.name  AS operator_name,
      o.email AS operator_email,
      va.status         AS my_status,
      va.role           AS my_role,
      va.assignment_id  AS my_assignment_id
    FROM events e
    JOIN operators o ON o.operator_id = e.operator_id
    LEFT JOIN volunteer_assignments va
      ON va.event_id = e.event_id AND va.volunteer_id = ${volunteer_id}
    WHERE e.max_volunteers > 0
      AND e.end_ts > NOW()
    ORDER BY e.start_ts ASC;
  `;

  const [volunteer] = await sql`
    SELECT skills, languages, availability FROM volunteers
    WHERE volunteer_id = ${volunteer_id}
  `;
  if (!volunteer) return events.map((e) => ({ ...e, match_score: null }));

  return events.map((event) => {
    const breakdown = computeMatchBreakdown(volunteer, event);
    return { ...event, match_score: breakdown.score, match_breakdown: breakdown };
  });
};

export const signUp = async (volunteer_id, event_id) => {
  const [event] = await sql`
    SELECT max_volunteers, num_volunteers FROM events
    WHERE event_id = ${event_id};
  `;
  if (!event) return null;
  if (event.num_volunteers >= event.max_volunteers) {
    const err = new Error("This event's volunteer slots are full");
    err.status = 409;
    throw err;
  }

  const [assignment] = await sql`
    INSERT INTO volunteer_assignments (volunteer_id, event_id, status, assigned_at, updated_at)
    VALUES (${volunteer_id}, ${event_id}, 'confirmed', NOW(), NOW())
    ON CONFLICT (volunteer_id, event_id) DO NOTHING
    RETURNING *;
  `;
  if (assignment) {
    await sql`
      UPDATE events SET num_volunteers = num_volunteers + 1, updated_at = NOW()
      WHERE event_id = ${event_id};
    `;
  }
  return assignment || null;
};

export const withdraw = async (volunteer_id, event_id) => {
  const [deleted] = await sql`
    DELETE FROM volunteer_assignments
    WHERE volunteer_id = ${volunteer_id} AND event_id = ${event_id}
    RETURNING *;
  `;
  if (deleted) {
    await sql`
      UPDATE events
      SET num_volunteers = GREATEST(num_volunteers - 1, 0), updated_at = NOW()
      WHERE event_id = ${event_id};
    `;
  }
  return deleted || null;
};
