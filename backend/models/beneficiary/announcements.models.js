import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

// ── Audience rules for a beneficiary ─────────────────────────────────────
//
// An announcement is visible to a beneficiary when:
//   everyone           -> always
//   all_beneficiaries  -> always
//   event_participants -> only if they're registered for a.event_id
//   event_people       -> only if they're registered for a.event_id
//   event_attendees    -> only if they were marked PRESENT at a.event_id
//   all_volunteers / event_volunteers -> never (volunteer-only)
//
// event_attendees is deliberately narrower than event_participants. The
// certificate notification uses it, and a registered no-show being told their
// Certificate of Participation is ready would be worse than sending nothing.
//
// Previously this was three UNION'd subqueries, one of which joined
// `follows`. The follow feature has been removed from the product, so that
// branch could never match anything; the whole thing collapses to one
// predicate. See docs/feature/announcements-all-roles/SPEC.md.
const visibleToBeneficiary = (beneficiaryID) => sql`(
  a.audience IN ('everyone', 'all_beneficiaries')
  OR (
    a.audience IN ('event_participants', 'event_people')
    AND EXISTS (
      SELECT 1 FROM registrations r
      WHERE r.event_id = a.event_id AND r.beneficiary_id = ${beneficiaryID}
    )
  )
  OR (
    a.audience = 'event_attendees'
    AND EXISTS (
      SELECT 1 FROM registrations r
      WHERE r.event_id = a.event_id AND r.beneficiary_id = ${beneficiaryID}
        AND r.present = TRUE
    )
  )
)`;

// Read state lives in a role-keyed table shared with volunteers; absence of
// a row means unread.
const readJoin = (beneficiaryID) => sql`
  LEFT JOIN announcement_reads ar
    ON ar.announcement_id = a.announcement_id
   AND ar.recipient_role = 'beneficiary'
   AND ar.recipient_id = ${beneficiaryID}
`;

const validatePaging = (page, numPerPage) => {
  const p = Number(page);
  const n = Number(numPerPage);
  if (!Number.isInteger(p) || p < 1) throw new HttpError(400, "Invalid page");
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Invalid numPerPage");
  return { p, n, offset: n * (p - 1) };
};

export const getAllAnnouncements = async (page, numPerPage, beneficiaryID) => {
  const { p, n, offset } = validatePaging(page, numPerPage);

  const [{ total }] = await sql/*sql*/`
    SELECT COUNT(*)::int AS total
    FROM announcements a
    WHERE ${visibleToBeneficiary(beneficiaryID)};
  `;

  const rows = await sql/*sql*/`
    SELECT
      a.*,
      c.name,
      c.picture,
      c.email,
      e.poster,
      (ar.read_at IS NOT NULL) AS is_read
    FROM announcements a
    INNER JOIN operators c ON c.operator_id = a.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    ${readJoin(beneficiaryID)}
    WHERE ${visibleToBeneficiary(beneficiaryID)}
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

// Announcements tied to events this beneficiary registered for.
export const getRegisteredAnnouncements = async (page, numPerPage, beneficiaryID) => {
  const { p, n, offset } = validatePaging(page, numPerPage);

  const [{ total }] = await sql/*sql*/`
    SELECT COUNT(*)::int AS total
    FROM announcements a
    INNER JOIN registrations r
      ON r.event_id = a.event_id AND r.beneficiary_id = ${beneficiaryID}
    -- event_attendees is gated on r.present rather than added to the IN list:
    -- the join already restricts this to events the beneficiary registered
    -- for, but a registered no-show must not see a certificate announcement.
    WHERE (a.audience IN ('everyone', 'all_beneficiaries', 'event_participants', 'event_people')
        OR (a.audience = 'event_attendees' AND r.present = TRUE));
  `;

  const rows = await sql/*sql*/`
    SELECT
      a.*,
      c.name,
      c.picture,
      c.email,
      r.registered_at,
      r.present,
      e.poster,
      (ar.read_at IS NOT NULL) AS is_read
    FROM announcements a
    INNER JOIN registrations r
      ON r.event_id = a.event_id AND r.beneficiary_id = ${beneficiaryID}
    INNER JOIN operators c ON c.operator_id = a.operator_id
    LEFT JOIN events e ON e.event_id = a.event_id
    ${readJoin(beneficiaryID)}
    WHERE (a.audience IN ('everyone', 'all_beneficiaries', 'event_participants', 'event_people')
        OR (a.audience = 'event_attendees' AND r.present = TRUE))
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

// Deprecated: the follow feature was removed from the product, so there is
// no "announcements from organisers you follow" set any more. The route is
// kept so an older client doesn't 404, and simply returns the same list as
// getAllAnnouncements.
export const getFollowingAnnouncements = getAllAnnouncements;

// ── Read tracking ────────────────────────────────────────────────────────

export const getUnreadCount = async (beneficiaryID) => {
  const [{ count }] = await sql/*sql*/`
    SELECT COUNT(*)::int AS count
    FROM announcements a
    ${readJoin(beneficiaryID)}
    WHERE ${visibleToBeneficiary(beneficiaryID)}
      AND ar.read_at IS NULL;
  `;
  return count;
};

// Idempotent. Ids the beneficiary can't actually see are ignored rather
// than inserted, so this can't be used to probe for other people's
// announcements.
export const markRead = async (beneficiaryID, announcementIds) => {
  if (!Array.isArray(announcementIds) || announcementIds.length === 0) {
    return { marked: 0 };
  }
  const ids = announcementIds
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);
  if (ids.length === 0) return { marked: 0 };

  const inserted = await sql/*sql*/`
    INSERT INTO announcement_reads (announcement_id, recipient_role, recipient_id)
    SELECT a.announcement_id, 'beneficiary', ${beneficiaryID}
    FROM announcements a
    WHERE a.announcement_id = ANY(${ids})
      AND ${visibleToBeneficiary(beneficiaryID)}
    ON CONFLICT DO NOTHING
    RETURNING announcement_id;
  `;
  return { marked: inserted.length };
};
