import postgres from "postgres";
import { HttpError } from "../../helpers/HttpError.js";
import { getTranscriptText } from "../../helpers/youtubeTranscript.js";
import { generateQuizFromTranscript } from "../../helpers/aiQuiz.js";

const sql = postgres(process.env.DATABASE_URL);

const getCourse = async (courseId) => {
  const rows = await sql`SELECT * FROM courses WHERE course_id = ${courseId};`;
  if (rows.length === 0) throw new HttpError(404, "Course not found");
  return rows[0];
};

export const getQuiz = async (courseId) => {
  await getCourse(courseId);
  const rows = await sql`SELECT * FROM course_quizzes WHERE course_id = ${courseId};`;
  if (rows.length === 0) return { course_id: Number(courseId), status: "not_generated" };
  return rows[0];
};

// Idempotent, same caching contract as course notes.
export const generateQuiz = async (courseId) => {
  const existing = await sql`
    SELECT * FROM course_quizzes WHERE course_id = ${courseId} AND status = 'ready';
  `;
  if (existing.length > 0) return existing[0];

  const course = await getCourse(courseId);

  try {
    const transcript = await getTranscriptText(course.youtube_video_id);
    const questions = await generateQuizFromTranscript(transcript, course.title);

    const [saved] = await sql`
      INSERT INTO course_quizzes (course_id, content, status, generated_at)
      VALUES (${courseId}, ${sql.json(questions)}, 'ready', now())
      ON CONFLICT (course_id) DO UPDATE
        SET content = EXCLUDED.content, status = 'ready', generated_at = now()
      RETURNING *;
    `;
    return saved;
  } catch (e) {
    await sql`
      INSERT INTO course_quizzes (course_id, content, status, generated_at)
      VALUES (${courseId}, NULL, 'failed', now())
      ON CONFLICT (course_id) DO UPDATE
        SET content = NULL, status = 'failed', generated_at = now();
    `;
    throw new HttpError(502, e.message || "Failed to generate quiz");
  }
};
