import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";
import { AUDIENCES, normaliseAudience } from "../../helpers/announcementAudiences.js";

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

  // Normalise on write. The form previously posted capitalised values
  // ('All') while every reader query matched lowercase ('all'), so
  // announcements created here never reached anyone. Normalising at the
  // boundary means a client sending an old or oddly-cased value still
  // produces a row the readers can find.
  const normalisedAudience = normaliseAudience(audience);

  const response = await sql`
        INSERT INTO announcements (operator_id, event_id, title, description, type, audience)
        VALUES (${operatorID}, ${event_id}, ${title}, ${description}, ${type}, ${normalisedAudience})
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

  // SECURITY: `fields` comes from `{ announcementID, ...req.body }` in the
  // controller, so its KEYS are attacker-controlled. They were previously
  // interpolated straight into the SET clause — values were parameterised
  // but column names were not, so a crafted key injected raw SQL.
  // Allowlisting the columns closes that; anything else is ignored.
  const EDITABLE_COLUMNS = ["title", "description", "type", "audience", "event_id"];

  const setClauses = [];
  const values = [];

  Object.entries(fields).forEach(([key, value]) => {
    if (!EDITABLE_COLUMNS.includes(key)) return;
    // Normalise audience here too, for the same reason as postAnnouncement:
    // otherwise an edit can reintroduce a value no reader query matches.
    const nextValue = key === "audience" ? normaliseAudience(value) : value;
    setClauses.push(`${key} = $${values.length + 1}`);
    values.push(nextValue);
  });

  if (setClauses.length === 0) {
    throw new HttpError(400, "No editable fields supplied");
  }

  setClauses.push(`updated_at = NOW()`);
  values.push(announcementID);

  const query = `
        UPDATE announcements
        SET ${setClauses.join(", ")}
        WHERE announcement_id = $${values.length}
        RETURNING *;
    `;

  const response = await sql.unsafe(query, values);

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

export const getPhonesByAudience = async (audience, event_id) => {
  const phones = new Set();
  const normalisedAudience = normaliseAudience(audience);

  if ([AUDIENCES.ALL_BENEFICIARIES, AUDIENCES.EVERYONE].includes(normalisedAudience)) {
    const rows = await sql`SELECT phone FROM beneficiaries WHERE phone IS NOT NULL AND phone <> ''`;
    rows.forEach(r => phones.add(r.phone));
  }

  if ([AUDIENCES.ALL_VOLUNTEERS, AUDIENCES.EVERYONE].includes(normalisedAudience)) {
    const rows = await sql`SELECT phone FROM volunteers WHERE phone IS NOT NULL AND phone <> ''`;
    rows.forEach(r => phones.add(r.phone));
  }

  if ([AUDIENCES.EVENT_PARTICIPANTS, AUDIENCES.EVENT_PEOPLE].includes(normalisedAudience) && event_id) {
    const rows = await sql`
      SELECT b.phone FROM beneficiaries b
      JOIN registrations r ON r.beneficiary_id = b.beneficiary_id
      WHERE r.event_id = ${event_id} AND b.phone IS NOT NULL AND b.phone <> ''
    `;
    rows.forEach(r => phones.add(r.phone));
  }

  if ([AUDIENCES.EVENT_VOLUNTEERS, AUDIENCES.EVENT_PEOPLE].includes(normalisedAudience) && event_id) {
    const rows = await sql`
      SELECT v.phone FROM volunteers v
      JOIN volunteer_assignments va ON va.volunteer_id = v.volunteer_id
      WHERE va.event_id = ${event_id}
        AND va.status <> 'cancelled'
        AND v.phone IS NOT NULL
        AND v.phone <> ''
    `;
    rows.forEach(r => phones.add(r.phone));
  }

  return [...phones];
};

export const logBroadcast = async (event_id, audience, content, status) => {
  await sql`
    INSERT INTO broadcast_log (event_id, segment, content, status)
    VALUES (${event_id ?? null}, ${audience}, ${content}, ${status})
  `;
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
