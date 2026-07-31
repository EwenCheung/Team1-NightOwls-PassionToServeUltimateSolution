import postgres from "postgres";
import { HttpError } from "../../helpers/HttpError.js";

const sql = postgres(process.env.DATABASE_URL);

const MAX_LENGTH = 20000;

// The learner's own notes for a course — private to them, distinct from
// the shared AI-generated `course_notes`.

export const getPersonalNote = async (beneficiaryId, courseId) => {
  const rows = await sql`
    SELECT course_id, content, updated_at
    FROM beneficiary_course_personal_notes
    WHERE beneficiary_id = ${beneficiaryId} AND course_id = ${courseId};
  `;
  if (rows.length === 0) {
    return { course_id: Number(courseId), content: "", updated_at: null };
  }
  return rows[0];
};

export const savePersonalNote = async (beneficiaryId, courseId, content) => {
  if (typeof content !== "string") {
    throw new HttpError(400, "content must be a string");
  }
  if (content.length > MAX_LENGTH) {
    throw new HttpError(400, `content exceeds ${MAX_LENGTH} characters`);
  }

  const courseExists = await sql`SELECT 1 FROM courses WHERE course_id = ${courseId};`;
  if (courseExists.length === 0) throw new HttpError(404, "Course not found");

  const [saved] = await sql`
    INSERT INTO beneficiary_course_personal_notes (beneficiary_id, course_id, content, updated_at)
    VALUES (${beneficiaryId}, ${courseId}, ${content}, now())
    ON CONFLICT (beneficiary_id, course_id) DO UPDATE
      SET content = EXCLUDED.content, updated_at = now()
    RETURNING course_id, content, updated_at;
  `;
  return saved;
};

// Used by the My Notes page so a learner's own writing shows up there
// too, not just the AI notes.
export const getAllPersonalNotes = async (beneficiaryId) => {
  return await sql`
    SELECT p.course_id, p.content, p.updated_at, c.title, c.track
    FROM beneficiary_course_personal_notes p
    JOIN courses c ON c.course_id = p.course_id
    WHERE p.beneficiary_id = ${beneficiaryId}
      AND length(trim(p.content)) > 0
    ORDER BY p.updated_at DESC;
  `;
};
