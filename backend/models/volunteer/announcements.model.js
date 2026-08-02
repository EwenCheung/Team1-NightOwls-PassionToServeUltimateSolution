import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

// ── Audience rules for a volunteer ───────────────────────────────────────
//
// An announcement is visible to a volunteer when:
//   everyone         -> always
//   all_volunteers   -> always
//   event_volunteers -> only if they're assigned to a.event_id
//   event_people     -> only if they're assigned to a.event_id
//   all_beneficiaries / event_participants -> never (beneficiary-only)
//
// Cancelled assignments are excluded: someone who withdrew from an event
// shouldn't keep receiving its logistics updates.
//
// See docs/feature/announcements-all-roles/SPEC.md.
const visibleToVolunteer = (volunteerID) => sql`(
  a.audience IN ('everyone', 'all_volunteers')
  OR (
    a.audience IN ('event_volunteers', 'event_people')
    AND EXISTS (
      SELECT 1 FROM volunteer_assignments va
      WHERE va.event_id = a.event_id
        AND va.volunteer_id = ${volunteerID}
        AND va.status <> 'cancelled'
    )
  )
)`;

// Read state shares the beneficiary table, keyed by role.
const readJoin = (volunteerID) => sql`
  LEFT JOIN announcement_reads ar
    ON ar.announcement_id = a.announcement_id
   AND ar.recipient_role = 'volunteer'
   AND ar.recipient_id = ${volunteerID}
`;

const validatePaging = (page, numPerPage) => {
  const p = Number(page);
  const n = Number(numPerPage);
  if (!Number.isInteger(p) || p < 1) throw new HttpError(400, "Invalid page");
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Invalid numPerPage");
  return { p, n, offset: n * (p - 1) };
};

export const getAllAnnouncements = async (page, numPerPage, volunteerID) => {
  const { p, n, offset } = validatePaging(page, numPerPage);

  const [{ total }] = await sql/*sql*/`
    SELECT COUNT(*)::int AS total
    FROM announcements a
    WHERE ${visibleToVolunteer(volunteerID)};
  `;

  const rows = await sql/*sql*/`
    SELECT
      a.*,
      c.name,
      c.picture,
      c.email,
      e.poster,
      e.title AS event_title,
      (ar.read_at IS NOT NULL) AS is_read
    FROM announcements a
    INNER JOIN operators c ON c.operator_id = a.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    ${readJoin(volunteerID)}
    WHERE ${visibleToVolunteer(volunteerID)}
    ORDER BY a.updated_at DESC
    LIMIT ${n}
    OFFSET ${offset};
  `;

  return {
    data: rows,
    page: p,
    numPerPage: n,
    total,
    totalPages: Math.ceil(total / n),
    hasNext: offset + rows.length < total,
  };
};

// Announcements tied to events this volunteer is actually assigned to —
// the "My Shifts" equivalent for messages.
export const getAssignedAnnouncements = async (page, numPerPage, volunteerID) => {
  const { p, n, offset } = validatePaging(page, numPerPage);

  const [{ total }] = await sql/*sql*/`
    SELECT COUNT(*)::int AS total
    FROM announcements a
    INNER JOIN volunteer_assignments va
      ON va.event_id = a.event_id
     AND va.volunteer_id = ${volunteerID}
     AND va.status <> 'cancelled'
    WHERE a.audience IN ('everyone', 'all_volunteers', 'event_volunteers', 'event_people');
  `;

  const rows = await sql/*sql*/`
    SELECT
      a.*,
      c.name,
      c.picture,
      c.email,
      e.poster,
      e.title AS event_title,
      va.role AS volunteer_role,
      va.status AS assignment_status,
      (ar.read_at IS NOT NULL) AS is_read
    FROM announcements a
    INNER JOIN volunteer_assignments va
      ON va.event_id = a.event_id
     AND va.volunteer_id = ${volunteerID}
     AND va.status <> 'cancelled'
    INNER JOIN operators c ON c.operator_id = a.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    ${readJoin(volunteerID)}
    WHERE a.audience IN ('everyone', 'all_volunteers', 'event_volunteers', 'event_people')
    ORDER BY a.updated_at DESC
    LIMIT ${n}
    OFFSET ${offset};
  `;

  return {
    data: rows,
    page: p,
    numPerPage: n,
    total,
    totalPages: Math.ceil(total / n),
    hasNext: offset + rows.length < total,
  };
};

// ── Read tracking ────────────────────────────────────────────────────────

export const getUnreadCount = async (volunteerID) => {
  const [{ count }] = await sql/*sql*/`
    SELECT COUNT(*)::int AS count
    FROM announcements a
    ${readJoin(volunteerID)}
    WHERE ${visibleToVolunteer(volunteerID)}
      AND ar.read_at IS NULL;
  `;
  return count;
};

// Idempotent. Ids outside this volunteer's audience are ignored rather
// than inserted, so it can't be used to probe for other people's messages.
export const markRead = async (volunteerID, announcementIds) => {
  if (!Array.isArray(announcementIds) || announcementIds.length === 0) {
    return { marked: 0 };
  }
  const ids = announcementIds
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
  if (ids.length === 0) return { marked: 0 };

  const inserted = await sql/*sql*/`
    INSERT INTO announcement_reads (announcement_id, recipient_role, recipient_id)
    SELECT a.announcement_id, 'volunteer', ${volunteerID}
    FROM announcements a
    WHERE a.announcement_id = ANY(${ids})
      AND ${visibleToVolunteer(volunteerID)}
    ON CONFLICT DO NOTHING
    RETURNING announcement_id;
  `;
  return { marked: inserted.length };
};
