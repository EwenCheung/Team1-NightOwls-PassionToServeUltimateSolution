import { neon } from "@neondatabase/serverless";
import { HttpError } from "../../helpers/HttpError.js";
const sql = neon(`${process.env.DATABASE_URL}`);

export const getAllAnnouncements = async (page, numPerPage, beneficiaryID) => {
  const offset = numPerPage * (page - 1);
const [{ total }] = await sql /*sql*/`
    WITH accessible_announcements AS (
      SELECT DISTINCT a.announcement_id
      FROM announcements a
      WHERE a.audience = 'all'

      UNION

      SELECT DISTINCT a.announcement_id
      FROM announcements a
      INNER JOIN follows f ON a.operator_id = f.operator_id
      WHERE a.audience = 'following'
      AND f.beneficiary_id = ${beneficiaryID}

      UNION

      SELECT DISTINCT a.announcement_id
      FROM announcements a
      INNER JOIN registrations r ON a.event_id = r.event_id
      WHERE a.audience = 'participants'
      AND r.beneficiary_id = ${beneficiaryID}
    )
    SELECT COUNT(*)::int AS total
    FROM accessible_announcements;
  `;
  const rows = await sql/*sql*/ `
    WITH accessible_announcements AS (
      SELECT DISTINCT
        a.*,
        c.name,
        c.cbd,
        c.picture,
        c.email,
        e.poster,
        'public' as access_type
      FROM announcements a
      INNER JOIN operators c ON c.operator_id = a.operator_id
      LEFT JOIN events e ON e.event_id = a.event_id
      WHERE a.audience = 'all'

      UNION

      SELECT DISTINCT
        a.*,
        c.name,
        c.cbd,
        c.picture,
        c.email,
        e.poster,
        'following' as access_type
      FROM announcements a
      INNER JOIN operators c ON a.operator_id = c.operator_id
      INNER JOIN follows f ON a.operator_id = f.operator_id
      LEFT JOIN events e ON e.event_id = a.event_id
      WHERE a.audience = 'following'
      AND f.beneficiary_id = ${beneficiaryID}

      UNION

      SELECT DISTINCT
        a.*,
        c.name,
        c.cbd,
        c.picture,
        c.email,
        e.poster,
        'registered' as access_type
      FROM announcements a
      INNER JOIN registrations r ON a.event_id = r.event_id
      INNER JOIN operators c ON c.operator_id = a.operator_id
      LEFT JOIN events e ON e.event_id = a.event_id
      WHERE a.audience = 'participants'
      AND r.beneficiary_id = ${beneficiaryID}
    )
    SELECT * FROM accessible_announcements
    ORDER BY updated_at DESC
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

export const getFollowingAnnouncements = async (
  page,
  numPerPage,
  beneficiaryID
) => {
  const p = Number(page);
  const n = Number(numPerPage);
  if (!Number.isInteger(p) || p < 1) throw new HttpError(400, "Invalid page");
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Invalid numPerPage");

  const offset = n * (p - 1);

  const [{ total }] = await sql/*sql*/ `
    SELECT COUNT(*)::int AS total
    FROM announcements a
    INNER JOIN operators c ON a.operator_id = c.operator_id
    INNER JOIN follows f ON c.operator_id = f.operator_id
    WHERE f.beneficiary_id = ${beneficiaryID}
    AND (a.audience = 'all' OR a.audience = 'following');
  `;

  const rows = await sql/*sql*/ `
    SELECT
      a.*,
      c.name,
      c.cbd,
      c.picture,
      c.email,
      f.followed_at,
      e.poster
    FROM announcements a
    INNER JOIN operators c ON a.operator_id = c.operator_id
    INNER JOIN follows f ON c.operator_id = f.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    WHERE f.beneficiary_id = ${beneficiaryID}
    AND (a.audience = 'all' OR a.audience = 'following')
    ORDER BY a.updated_at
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

export const getRegisteredAnnouncements = async (
  page,
  numPerPage,
  beneficiaryID
) => {
  const p = Number(page);
  const n = Number(numPerPage);
  if (!Number.isInteger(p) || p < 1) throw new HttpError(400, "Invalid page");
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Invalid numPerPage");

  const offset = n * (p - 1);

  const [{ total }] = await sql/*sql*/ `
    SELECT COUNT(*)::int AS total
    FROM announcements a
    INNER JOIN registrations r ON a.event_id = r.event_id
    INNER JOIN operators c ON c.operator_id = a.operator_id
    WHERE r.beneficiary_id = ${beneficiaryID}
    AND (a.audience = 'all' OR a.audience = 'participants');
  `;

  const rows = await sql/*sql*/ `
    SELECT
      a.*,
      c.name,
      c.cbd,
      c.picture,
      c.email,
      r.registered_at,
      r.present,
      e.poster
    FROM announcements a
    INNER JOIN registrations r ON a.event_id = r.event_id
    INNER JOIN operators c ON c.operator_id = a.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    WHERE r.beneficiary_id = ${beneficiaryID}
    AND (a.audience = 'all' OR a.audience = 'participants')
    ORDER BY a.updated_at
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
