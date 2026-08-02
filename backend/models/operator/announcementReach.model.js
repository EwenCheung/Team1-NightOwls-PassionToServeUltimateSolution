import { sql } from '../../helpers/db.js';
import { AUDIENCES, normaliseAudience } from '../../helpers/announcementAudiences.js';

// How many people a given audience actually reaches, and how many of them
// have read it. Operators currently post with no idea who receives a
// message or whether anyone saw it — this is the feedback loop.

/**
 * Recipient count for an audience, before anything is sent.
 * event_id is only used by the event-scoped audiences.
 */
export const getReachForAudience = async (audience, eventId = null) => {
  const aud = normaliseAudience(audience);

  switch (aud) {
    case AUDIENCES.ALL_BENEFICIARIES: {
      const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM beneficiaries;`;
      return { audience: aud, beneficiaries: count, volunteers: 0, total: count };
    }

    case AUDIENCES.ALL_VOLUNTEERS: {
      const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM volunteers;`;
      return { audience: aud, beneficiaries: 0, volunteers: count, total: count };
    }

    case AUDIENCES.EVERYONE: {
      const [{ b }] = await sql`SELECT COUNT(*)::int AS b FROM beneficiaries;`;
      const [{ v }] = await sql`SELECT COUNT(*)::int AS v FROM volunteers;`;
      return { audience: aud, beneficiaries: b, volunteers: v, total: b + v };
    }

    case AUDIENCES.EVENT_PARTICIPANTS: {
      if (!eventId) return { audience: aud, beneficiaries: 0, volunteers: 0, total: 0 };
      const [{ count }] = await sql`
        SELECT COUNT(*)::int AS count FROM registrations WHERE event_id = ${eventId};
      `;
      return { audience: aud, beneficiaries: count, volunteers: 0, total: count };
    }

    case AUDIENCES.EVENT_VOLUNTEERS: {
      if (!eventId) return { audience: aud, beneficiaries: 0, volunteers: 0, total: 0 };
      // Cancelled assignments are excluded, matching how the volunteer
      // reader query decides visibility.
      const [{ count }] = await sql`
        SELECT COUNT(*)::int AS count
        FROM volunteer_assignments
        WHERE event_id = ${eventId} AND status <> 'cancelled';
      `;
      return { audience: aud, beneficiaries: 0, volunteers: count, total: count };
    }

    case AUDIENCES.EVENT_PEOPLE: {
      if (!eventId) return { audience: aud, beneficiaries: 0, volunteers: 0, total: 0 };
      const [{ count: beneficiaries }] = await sql`
        SELECT COUNT(*)::int AS count FROM registrations WHERE event_id = ${eventId};
      `;
      const [{ count: volunteers }] = await sql`
        SELECT COUNT(*)::int AS count
        FROM volunteer_assignments
        WHERE event_id = ${eventId} AND status <> 'cancelled';
      `;
      return {
        audience: aud,
        beneficiaries,
        volunteers,
        total: beneficiaries + volunteers,
      };
    }

    default:
      return { audience: aud, beneficiaries: 0, volunteers: 0, total: 0 };
  }
};

/**
 * Read stats for announcements this operator has already sent.
 * Returns a map of announcement_id -> { reach, readCount }.
 *
 * Reach is recomputed live rather than snapshotted at send time: if two
 * more people register for an event, the denominator should grow. That
 * means "12 of 40 read" can shift as the audience does, which is the
 * honest reading of "how many of the current audience have seen this".
 */
export const getReadStatsForOperator = async (operatorID) => {
  const rows = await sql`
    SELECT
      a.announcement_id,
      a.audience,
      a.event_id,
      COUNT(ar.announcement_id)::int AS read_count
    FROM announcements a
    LEFT JOIN announcement_reads ar ON ar.announcement_id = a.announcement_id
    WHERE a.operator_id = ${operatorID}
    GROUP BY a.announcement_id, a.audience, a.event_id;
  `;

  const stats = {};
  for (const row of rows) {
    const reach = await getReachForAudience(row.audience, row.event_id);
    stats[row.announcement_id] = {
      readCount: row.read_count,
      reach: reach.total,
    };
  }
  return stats;
};
