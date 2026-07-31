import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);

export const getShifts = async (volunteer_id) => {
  return sql`
    SELECT
      va.assignment_id,
      va.status,
      va.role,
      va.assigned_at,
      e.event_id,
      e.title,
      e.subheader,
      e.description,
      e.location,
      e.start_ts,
      e.end_ts,
      e.poster,
      o.name  AS operator_name,
      o.email AS operator_email
    FROM volunteer_assignments va
    JOIN events    e ON e.event_id    = va.event_id
    JOIN operators o ON o.operator_id = e.operator_id
    WHERE va.volunteer_id = ${volunteer_id}
      AND va.status IN ('pending', 'confirmed')
    ORDER BY e.start_ts ASC;
  `;
};
