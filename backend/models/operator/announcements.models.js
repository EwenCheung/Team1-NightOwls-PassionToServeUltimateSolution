import { neon } from "@neondatabase/serverless";
const sql = neon(`${process.env.DATABASE_URL}`);
import { HttpError } from "../../helpers/HttpError.js";

export const postAnnouncement = async (
  operatorID,
  event_id,
  title,
  description,
  type,
  audience,
) => {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${event_id}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  const { operator_id } = event[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
  const response = await sql`
        INSERT INTO announcements (operator_id, event_id, title, description, type, audience)
        VALUES (${operatorID}, ${event_id}, ${title}, ${description}, ${type}, ${audience})
        RETURNING *`;
  return response;
};

export const editAnnouncement = async (
  announcementID,
  operatorID,
  fields,
) => {
  const announcement = await sql`
        SELECT operator_id FROM announcements
        WHERE announcement_id = ${announcementID}
    `;

  if (!announcement[0]) {
    throw new HttpError(404, "No such announcement");
  }

  const { operator_id } = announcement[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your announcement");
  }

  const setClauses = [];
  const values = [];

  Object.entries(fields).forEach(([key, value]) => {
    setClauses.push(`${key} = $${values.length + 1}`);
    values.push(value);
  });

  setClauses.push(`updated_at = NOW()`);
  values.push(announcementID);

  const query = `
        UPDATE announcements
        SET ${setClauses.join(", ")}
        WHERE announcement_id = $${values.length}
        RETURNING *;
    `;

  const response = await sql.query(query, values);

  return response;
};

export const deleteAnnouncement = async (announcementID, operatorID) => {
  const announcement = await sql`
        SELECT operator_id FROM announcements
        WHERE announcement_id = ${announcementID}
    `;

  if (!announcement[0]) {
    throw new HttpError(404, "No such announcement");
  }

  const { operator_id } = announcement[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your announcement");
  }

  const response = await sql`
        DELETE FROM announcements
        WHERE announcement_id = ${announcementID}
        RETURNING *`;
  return response;
};

export const getRecentAnnouncements = async (operatorID, numAnnouncements) => {
  const limit = parseInt(numAnnouncements, 10);
  if (!Number.isFinite(limit) || limit <= 0) {
    throw new HttpError(400, "numAnnouncements must be a positive integer");
  }

  const response = await sql`
        SELECT * FROM announcements
        WHERE operator_id = ${operatorID}
        ORDER BY updated_at DESC
        LIMIT ${numAnnouncements};`;
  return response;
};

export const getOperatorAnnouncements = async (page, numPerPage, operatorID) => {
  const offset = numPerPage * (page - 1);
  const [{ total }] = await sql`
    SELECT COUNT(*)::int AS total
    FROM announcements a
    WHERE a.operator_id = ${operatorID};
  `;
  const rows = await sql`
    SELECT
      a.*,
      c.name,
      c.cbd,
      c.picture,
      c.email,
      e.poster,
      e.title as event_title
    FROM announcements a
    INNER JOIN operators c ON c.operator_id = a.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    WHERE a.operator_id = ${operatorID}
    ORDER BY a.updated_at DESC
    LIMIT ${numPerPage}
    OFFSET ${offset};
  `;

  return {
    data: rows,
    page,
    numPerPage,
    total,
    totalPages: Math.ceil(total / numPerPage),
    hasNext: offset + rows.length < total,
  };
};
