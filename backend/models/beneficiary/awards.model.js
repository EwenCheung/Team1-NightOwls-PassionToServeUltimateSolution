import { sql } from "../../helpers/db.js";

// Everything a beneficiary has earned: lesson badges, track certificates and
// event participation certificates.
//
// Badges have no table of their own. A per-lesson badge IS a
// beneficiary_course_progress row — that table already has
// (beneficiary_id, course_id, completed_at) with a composite primary key, which
// is structurally identical to volunteer_badges. Deriving it means adding a
// course automatically creates its badge, with no seed list to drift out of
// sync with the course list, and no beneficiary rows in badge_definitions
// (which volunteer/badges.model.js reads unfiltered, so they would appear as
// permanently-unearnable tiles on every volunteer's badge wall).

export const getBeneficiaryName = async (beneficiaryId) => {
  const [row] = await sql`
        SELECT name FROM beneficiaries WHERE beneficiary_id = ${beneficiaryId}`;
  return row?.name ?? null;
};

// Both kinds in one list — the awards page shows them in labelled sections but
// wants a single ordered read, not a UNION of two tables.
//
// The event/track joins are DECORATION ONLY. Everything the certificate prints
// comes from the snapshot columns (title, subtitle, completed_on), because
// event_id is set to NULL when an event is deleted and a track's label can
// change. The document must not shift under someone who has already printed it.
export const getCertificates = async (beneficiaryId) => {
  return sql`
        SELECT bc.certificate_id, bc.kind, bc.title, bc.subtitle,
               bc.context_json, bc.completed_on, bc.issued_at,
               bc.event_id, bc.track,
               e.location, e.start_ts, e.end_ts,
               o.name AS operator_name,
               t.icon AS track_icon
        FROM beneficiary_certificates bc
        LEFT JOIN events        e ON e.event_id    = bc.event_id
        LEFT JOIN operators     o ON o.operator_id = e.operator_id
        LEFT JOIN course_tracks t ON t.track       = bc.track
        WHERE bc.beneficiary_id = ${beneficiaryId}
        ORDER BY bc.completed_on DESC, bc.issued_at DESC`;
};

// Every lesson, earned or not — a badge wall is a SET, and showing only the
// filled slots hides the thing that makes it motivating: how many are left.
// earned_at is NULL for lessons not yet completed.
//
// LEFT JOIN from courses (not INNER from progress) is what makes the unearned
// ones appear. This is also the first reader of
// beneficiary_course_progress.completed_at, which has been written since the
// course feature shipped and never selected until now.
export const getLessonBadges = async (beneficiaryId) => {
  return sql`
        SELECT c.course_id, c.track, c.order_in_track, c.title, c.description,
               COALESCE(t.label, initcap(replace(c.track, '_', ' '))) AS track_label,
               COALESCE(t.icon, '🎓') AS icon,
               p.completed_at AS earned_at
        FROM courses c
        LEFT JOIN course_tracks t ON t.track = c.track
        LEFT JOIN beneficiary_course_progress p
               ON p.course_id = c.course_id AND p.beneficiary_id = ${beneficiaryId}
        ORDER BY c.track, c.order_in_track`;
};

// Per-track done/total, so a learner who has finished nothing still sees where
// they are rather than an empty page — an empty achievements screen is a dead
// end for exactly the person who most needs encouragement.
export const getTracksProgress = async (beneficiaryId) => {
  return sql`
        SELECT c.track,
               COALESCE(t.label, initcap(replace(c.track, '_', ' '))) AS label,
               COALESCE(t.icon, '🎓') AS icon,
               COUNT(*)::int AS total,
               COUNT(p.course_id)::int AS done
        FROM courses c
        LEFT JOIN course_tracks t ON t.track = c.track
        LEFT JOIN beneficiary_course_progress p
               ON p.course_id = c.course_id AND p.beneficiary_id = ${beneficiaryId}
        GROUP BY c.track, t.label, t.icon
        ORDER BY label`;
};

// Scoped to the owner so certificate ids can't be enumerated.
export const getCertificateById = async (beneficiaryId, certificateId) => {
  const [row] = await sql`
        SELECT bc.*, o.name AS operator_name, t.icon AS track_icon
        FROM beneficiary_certificates bc
        LEFT JOIN events        e ON e.event_id    = bc.event_id
        LEFT JOIN operators     o ON o.operator_id = e.operator_id
        LEFT JOIN course_tracks t ON t.track       = bc.track
        WHERE bc.certificate_id = ${certificateId}
          AND bc.beneficiary_id = ${beneficiaryId}`;
  return row ?? null;
};
