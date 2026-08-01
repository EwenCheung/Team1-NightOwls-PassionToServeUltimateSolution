import { sql } from '../../helpers/db.js';

export const getVolunteerName = async (volunteer_id) => {
  const [row] = await sql`
    SELECT name FROM volunteers WHERE volunteer_id = ${volunteer_id};
  `;
  return row?.name ?? null;
};

export const getCertificates = async (volunteer_id) => {
  return sql`
    SELECT
      c.certificate_id,
      c.hours,
      c.certificate_url,
      c.issued_at,
      e.event_id,
      e.title,
      e.start_ts,
      e.end_ts,
      o.name AS operator_name
    FROM certificates c
    LEFT JOIN events    e ON e.event_id    = c.event_id
    LEFT JOIN operators o ON o.operator_id = e.operator_id
    WHERE c.volunteer_id = ${volunteer_id}
    ORDER BY c.issued_at DESC;
  `;
};

export const getHoursSummary = async (volunteer_id) => {
  const [row] = await sql`
    SELECT
      COUNT(*)::int        AS total_shifts,
      COALESCE(SUM(hours), 0) AS total_hours
    FROM certificates
    WHERE volunteer_id = ${volunteer_id};
  `;
  return row;
};
