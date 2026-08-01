import { sql } from "../../helpers/db.js";
import { HttpError } from "../../helpers/HttpError.js";

// Operator-side view of courses, for editing how the AI teacher should teach
// each one. Read-only apart from the teaching profile: creating and deleting
// courses is not part of this feature, and the beneficiary-side model owns
// everything to do with progress and unlocking.

// Same reasoning as the caps in ai_settings.model.js — this text is sent on
// every AI teacher message for that course, so length is a recurring cost
// rather than a one-off.
const MAX_PERSONA = 500;
const MAX_NOTES = 2000;
const MAX_TAGS = 10;
const MAX_TAG_LEN = 60;

export const listForTeaching = async () => {
  return sql`
        SELECT course_id, track, order_in_track, title,
               teaching_persona, teaching_notes, skills_taught, prerequisites
        FROM courses
        ORDER BY track, order_in_track`;
};

// An empty string means "cleared" and is stored as NULL, so composePrompt-style
// callers only ever have to test one representation of "not set".
function cleanText(value, field, max) {
  if (value === undefined) return undefined;
  if (value !== null && typeof value !== "string") {
    throw new HttpError(400, `${field} must be text`);
  }
  const trimmed = value === null ? null : value.trim();
  if (trimmed && trimmed.length > max) {
    throw new HttpError(400, `${field} is too long (max ${max} characters)`);
  }
  return trimmed || null;
}

// Empty array and NULL both mean "nothing listed"; NULL is kept as the single
// representation so the column reads consistently.
function cleanTags(value, field) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (!Array.isArray(value)) throw new HttpError(400, `${field} must be a list`);

  const cleaned = value
    .filter((t) => typeof t === "string" && t.trim())
    .map((t) => t.trim().slice(0, MAX_TAG_LEN));

  if (cleaned.length > MAX_TAGS) {
    throw new HttpError(400, `${field} can have at most ${MAX_TAGS} entries`);
  }
  return cleaned.length ? cleaned : null;
}

export const updateTeachingProfile = async (courseId, patch) => {
  const [existing] = await sql`
        SELECT teaching_persona, teaching_notes, skills_taught, prerequisites
        FROM courses WHERE course_id = ${courseId}`;
  if (!existing) throw new HttpError(404, "No such course");

  const changes = {
    teaching_persona: cleanText(patch?.teaching_persona, "teaching_persona", MAX_PERSONA),
    teaching_notes: cleanText(patch?.teaching_notes, "teaching_notes", MAX_NOTES),
    skills_taught: cleanTags(patch?.skills_taught, "skills_taught"),
    prerequisites: cleanTags(patch?.prerequisites, "prerequisites"),
  };

  if (Object.values(changes).every((v) => v === undefined)) {
    throw new HttpError(400, "No valid fields to update");
  }

  // Read-merge-write rather than a dynamic SET clause: one row, one editing
  // screen, a handful of staff. The merged form is far easier to follow than
  // assembling SQL fragments, and a lost-update race here isn't worth the
  // machinery to prevent.
  const merged = { ...existing };
  for (const [k, v] of Object.entries(changes)) {
    if (v !== undefined) merged[k] = v;
  }

  const [row] = await sql`
        UPDATE courses SET
            teaching_persona = ${merged.teaching_persona},
            teaching_notes   = ${merged.teaching_notes},
            skills_taught    = ${merged.skills_taught},
            prerequisites    = ${merged.prerequisites}
        WHERE course_id = ${courseId}
        RETURNING course_id, track, order_in_track, title,
                  teaching_persona, teaching_notes, skills_taught, prerequisites`;
  return row;
};
