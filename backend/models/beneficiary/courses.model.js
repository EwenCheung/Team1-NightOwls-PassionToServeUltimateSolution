import { sql } from "../../helpers/db.js";
import { HttpError } from "../../helpers/HttpError.js";
import {
  getTranscriptSegments,
  isTranscriptUnavailableError,
} from "../../helpers/youtubeTranscript.js";


// Returns every course grouped by track, each annotated with this
// beneficiary's status: 'locked' | 'available' | 'completed'.
// First course in a track is always available; each subsequent course
// unlocks once the previous one has a completion row.
export const getCoursesWithProgress = async (beneficiaryId) => {
  const courses = await sql`
    SELECT course_id, track, order_in_track, title, description, youtube_video_id
    FROM courses
    ORDER BY track, order_in_track;
  `;

  const completedRows = await sql`
    SELECT course_id FROM beneficiary_course_progress
    WHERE beneficiary_id = ${beneficiaryId};
  `;
  const completedIds = new Set(completedRows.map((r) => r.course_id));

  const byTrack = new Map();
  for (const course of courses) {
    if (!byTrack.has(course.track)) byTrack.set(course.track, []);
    byTrack.get(course.track).push(course);
  }

  const tracks = [];
  for (const [track, trackCourses] of byTrack) {
    let prevCompleted = true; // first course in a track is always available
    const withStatus = trackCourses.map((course) => {
      const isCompleted = completedIds.has(course.course_id);
      const status = isCompleted ? "completed" : prevCompleted ? "available" : "locked";
      prevCompleted = isCompleted;
      return { ...course, status };
    });
    tracks.push({ track, courses: withStatus });
  }

  return tracks;
};

export const getCourseWithStatus = async (beneficiaryId, courseId) => {
  const rows = await sql`
    SELECT course_id, track, order_in_track, title, description, youtube_video_id
    FROM courses WHERE course_id = ${courseId};
  `;
  if (rows.length === 0) throw new HttpError(404, "Course not found");
  const course = rows[0];

  let status = "available";
  if (course.order_in_track > 1) {
    const prevRows = await sql`
      SELECT course_id FROM courses
      WHERE track = ${course.track} AND order_in_track = ${course.order_in_track - 1};
    `;
    if (prevRows.length > 0) {
      const prevCompleted = await sql`
        SELECT 1 FROM beneficiary_course_progress
        WHERE beneficiary_id = ${beneficiaryId} AND course_id = ${prevRows[0].course_id};
      `;
      status = prevCompleted.length > 0 ? "available" : "locked";
    }
  }

  const completedCheck = await sql`
    SELECT 1 FROM beneficiary_course_progress
    WHERE beneficiary_id = ${beneficiaryId} AND course_id = ${courseId};
  `;
  if (completedCheck.length > 0) status = "completed";

  return { ...course, status };
};

export const markComplete = async (beneficiaryId, courseId) => {
  const rows = await sql`
    SELECT course_id, track, order_in_track FROM courses WHERE course_id = ${courseId};
  `;
  if (rows.length === 0) throw new HttpError(404, "Course not found");
  const course = rows[0];

  if (course.order_in_track > 1) {
    const prevRows = await sql`
      SELECT course_id FROM courses
      WHERE track = ${course.track} AND order_in_track = ${course.order_in_track - 1};
    `;
    if (prevRows.length > 0) {
      const prevCompleted = await sql`
        SELECT 1 FROM beneficiary_course_progress
        WHERE beneficiary_id = ${beneficiaryId} AND course_id = ${prevRows[0].course_id};
      `;
      if (prevCompleted.length === 0) {
        throw new HttpError(400, "Complete the previous course in this track first");
      }
    }
  }

  await sql`
    INSERT INTO beneficiary_course_progress (beneficiary_id, course_id)
    VALUES (${beneficiaryId}, ${courseId})
    ON CONFLICT (beneficiary_id, course_id) DO NOTHING;
  `;

  // Finishing the last lesson in a track earns a printable certificate.
  // Deliberately swallowed: a bug in the award path must never stop somebody
  // from completing a lesson, which is the thing they actually came to do.
  let certificate = null;
  try {
    certificate = await awardTrackCertificate(beneficiaryId, course.track);
  } catch (e) {
    console.error("[courses] track certificate award failed", {
      beneficiaryId, track: course.track, message: e.message,
    });
  }

  // `certificate` is additive — existing callers reading { ok, courseId } are
  // unaffected. It is non-null only on the lesson that completes a track, and
  // null when re-completing an already-certified one, which is what lets the
  // frontend celebrate exactly once.
  return { ok: true, courseId: Number(courseId), track: course.track, certificate };
};

// Awards the track certificate if — and only if — this beneficiary has now
// completed every lesson in the track.
//
// WHY THIS IS WRITE-TIME AND NOT COMPUTED WHEN THE AWARDS PAGE LOADS
// ------------------------------------------------------------------
// Completion is "lessons done = lessons in track", and the right-hand side
// GROWS when staff add a lesson (which has already happened twice). Evaluated
// later, a learner who finished a 3-lesson track before a 4th was added would
// silently lose the certificate they had earned. Evaluated here, at the only
// moment the predicate is guaranteed correct, the row is written once and no
// later content edit can withdraw it.
//
// One statement, so a double-click cannot double-award and there is no
// read-then-write race. ON CONFLICT must repeat the partial index's predicate.
export const awardTrackCertificate = async (beneficiaryId, track) => {
  const rows = await sql`
    WITH agg AS (
      SELECT
        c.track,
        MAX(t.label)                     AS label,
        COUNT(DISTINCT c.course_id)::int AS total,
        COUNT(DISTINCT p.course_id)::int AS done,
        MAX(p.completed_at)              AS finished_at,
        ARRAY_AGG(DISTINCT c.title)      AS lesson_titles,
        COALESCE(ARRAY_AGG(DISTINCT s) FILTER (WHERE s IS NOT NULL), '{}') AS skills
      FROM courses c
      LEFT JOIN course_tracks t ON t.track = c.track
      LEFT JOIN beneficiary_course_progress p
             ON p.course_id = c.course_id AND p.beneficiary_id = ${beneficiaryId}
      -- COUNT(DISTINCT ...) above is load-bearing: this LATERAL fans each
      -- course out into one row per skill, so a plain COUNT(*) would overcount
      -- the total and the track would never complete.
      LEFT JOIN LATERAL unnest(COALESCE(c.skills_taught, '{}')) AS s ON TRUE
      WHERE c.track = ${track}
      GROUP BY c.track
    )
    INSERT INTO beneficiary_certificates
      (beneficiary_id, kind, track, title, subtitle, context_json, completed_on)
    SELECT
      ${beneficiaryId}, 'track', agg.track,
      'Certificate of Completion',
      COALESCE(agg.label, initcap(replace(agg.track, '_', ' '))),
      jsonb_build_object(
        'lesson_count',  agg.total,
        'lesson_titles', to_jsonb(agg.lesson_titles),
        'skills',        to_jsonb(agg.skills)
      ),
      agg.finished_at::date
    FROM agg
    WHERE agg.total > 0 AND agg.done = agg.total
    ON CONFLICT (beneficiary_id, track) WHERE kind = 'track' DO NOTHING
    RETURNING *;
  `;
  return rows[0] ?? null;
};

// How this course should be taught, for the AI teacher.
//
// The profile normally lives on the TRACK — how you teach is a property of the
// subject, not of the individual video — so a course added tomorrow inherits
// its track's coaching without anyone re-entering it. A value on the course row
// is an override for the rare lesson that needs something different, which is
// why COALESCE puts the course first.
//
// LEFT JOIN, not INNER: a course whose track has no row yet should still get an
// answer, just an uncoached one. Returns null rather than throwing for a missing
// course too — a chat with a stale id should still be answered from the
// transcript. The teacher is not the place to enforce that a course exists.
export const getTeachingProfile = async (courseId) => {
  const rows = await sql`
    SELECT c.course_id, c.title, c.track,
           COALESCE(c.teaching_persona, t.teaching_persona) AS teaching_persona,
           COALESCE(c.teaching_notes,   t.teaching_notes)   AS teaching_notes
    FROM courses c
    LEFT JOIN course_tracks t ON t.track = c.track
    WHERE c.course_id = ${courseId};
  `;
  return rows[0] ?? null;
};

// Timestamped transcript segments for the AI teacher chat's proactive
// windowing (explain the bit just watched, not the whole video). Same
// source as AI notes generation (helpers/youtubeTranscript.js) — one
// transcript fetch shared by both features.
export const getCourseTranscript = async (courseId) => {
  const rows = await sql`
    SELECT youtube_video_id FROM courses WHERE course_id = ${courseId};
  `;
  if (rows.length === 0) throw new HttpError(404, "Course not found");

  try {
    return await getTranscriptSegments(rows[0].youtube_video_id);
  } catch (error) {
    if (isTranscriptUnavailableError(error)) {
      throw new HttpError(422, "This video doesn't have captions available.");
    }
    throw error;
  }
};
