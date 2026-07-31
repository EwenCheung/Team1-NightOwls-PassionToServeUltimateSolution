import postgres from "postgres";
import { HttpError } from "../../helpers/HttpError.js";
import { getTranscriptText } from "../../helpers/youtubeTranscript.js";
import { generateNotesFromTranscript } from "../../helpers/aiNotes.js";

const sql = postgres(process.env.DATABASE_URL);

const getCourse = async (courseId) => {
  const rows = await sql`SELECT * FROM courses WHERE course_id = ${courseId};`;
  if (rows.length === 0) throw new HttpError(404, "Course not found");
  return rows[0];
};

// English notes live in `course_notes` (course_id is the whole key —
// this table predates the language feature and stays as-is).
// Every other language lives in `course_notes_translations`, keyed by
// (course_id, lang), so English behavior/perf is untouched.

export const getNotes = async (courseId, lang = "en") => {
  await getCourse(courseId); // 404s if the course itself doesn't exist

  if (lang === "en") {
    const rows = await sql`SELECT * FROM course_notes WHERE course_id = ${courseId};`;
    if (rows.length === 0) return { course_id: Number(courseId), lang, status: "not_generated" };
    return { ...rows[0], lang };
  }

  const rows = await sql`
    SELECT * FROM course_notes_translations WHERE course_id = ${courseId} AND lang = ${lang};
  `;
  if (rows.length === 0) return { course_id: Number(courseId), lang, status: "not_generated" };
  return rows[0];
};

// Idempotent: if notes for this (course, lang) are already 'ready', just
// returns the cached row instead of calling the AI provider again.
export const generateNotes = async (courseId, lang = "en") => {
  if (lang === "en") {
    const existing = await sql`
      SELECT * FROM course_notes WHERE course_id = ${courseId} AND status = 'ready';
    `;
    if (existing.length > 0) return { ...existing[0], lang };
  } else {
    const existing = await sql`
      SELECT * FROM course_notes_translations
      WHERE course_id = ${courseId} AND lang = ${lang} AND status = 'ready';
    `;
    if (existing.length > 0) return existing[0];
  }

  const course = await getCourse(courseId);

  try {
    const transcript = await getTranscriptText(course.youtube_video_id);
    const notes = await generateNotesFromTranscript(transcript, course.title, lang);

    if (lang === "en") {
      const [saved] = await sql`
        INSERT INTO course_notes (course_id, content, status, generated_at)
        VALUES (${courseId}, ${sql.json(notes)}, 'ready', now())
        ON CONFLICT (course_id) DO UPDATE
          SET content = EXCLUDED.content, status = 'ready', generated_at = now()
        RETURNING *;
      `;
      return { ...saved, lang };
    }

    const [saved] = await sql`
      INSERT INTO course_notes_translations (course_id, lang, content, status, generated_at)
      VALUES (${courseId}, ${lang}, ${sql.json(notes)}, 'ready', now())
      ON CONFLICT (course_id, lang) DO UPDATE
        SET content = EXCLUDED.content, status = 'ready', generated_at = now()
      RETURNING *;
    `;
    return saved;
  } catch (e) {
    if (lang === "en") {
      await sql`
        INSERT INTO course_notes (course_id, content, status, generated_at)
        VALUES (${courseId}, NULL, 'failed', now())
        ON CONFLICT (course_id) DO UPDATE
          SET content = NULL, status = 'failed', generated_at = now();
      `;
    } else {
      await sql`
        INSERT INTO course_notes_translations (course_id, lang, content, status, generated_at)
        VALUES (${courseId}, ${lang}, NULL, 'failed', now())
        ON CONFLICT (course_id, lang) DO UPDATE
          SET content = NULL, status = 'failed', generated_at = now();
      `;
    }
    // Surface the real reason (no transcript vs no API key vs provider error)
    // so the frontend/dev can tell what actually went wrong.
    throw new HttpError(502, e.message || "Failed to generate notes");
  }
};

// Used by the "My Notes" page — every course this beneficiary can see
// (i.e. not locked) that already has ready English notes generated.
export const getAllReadyNotesForBeneficiary = async (beneficiaryId) => {
  const courses = await sql`
    SELECT c.course_id, c.track, c.order_in_track, c.title, c.description,
           n.content, n.generated_at
    FROM courses c
    JOIN course_notes n ON n.course_id = c.course_id AND n.status = 'ready'
    ORDER BY c.track, c.order_in_track;
  `;

  const completedRows = await sql`
    SELECT course_id FROM beneficiary_course_progress WHERE beneficiary_id = ${beneficiaryId};
  `;
  const completedIds = new Set(completedRows.map((r) => r.course_id));

  // Recompute locked/available/completed the same way courses.model.js does,
  // so a beneficiary never sees notes for a course they haven't unlocked.
  const byTrack = new Map();
  for (const c of courses) {
    if (!byTrack.has(c.track)) byTrack.set(c.track, []);
    byTrack.get(c.track).push(c);
  }

  // Need full track course lists (not just ones with notes) to correctly
  // determine lock state, so fetch all courses per track too.
  const allCourses = await sql`SELECT course_id, track, order_in_track FROM courses ORDER BY track, order_in_track;`;
  const allByTrack = new Map();
  for (const c of allCourses) {
    if (!allByTrack.has(c.track)) allByTrack.set(c.track, []);
    allByTrack.get(c.track).push(c);
  }

  const visibleCourseIds = new Set();
  for (const [track, list] of allByTrack) {
    let prevCompleted = true;
    for (const c of list) {
      const isCompleted = completedIds.has(c.course_id);
      const locked = !prevCompleted && !isCompleted;
      if (!locked) visibleCourseIds.add(c.course_id);
      prevCompleted = isCompleted;
    }
  }

  return courses.filter((c) => visibleCourseIds.has(c.course_id));
};
