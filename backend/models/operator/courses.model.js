import { sql } from "../../helpers/db.js";
import { HttpError } from "../../helpers/HttpError.js";

// Operator-side editing of how the AI teacher should teach.
//
// The unit of editing is the TRACK, not the course: how you teach is a property
// of the subject, so setting it once for "computer literacy" covers every
// lesson in it — including ones added later. A course-level value is an
// override for the rare lesson that needs something different.
//
// Creating, ordering and unlocking courses are NOT here. Those belong to the
// beneficiary-side course model that already owns them.

// Same reasoning as the caps in ai_settings.model.js — this text is sent on
// every AI teacher message, so length is a recurring cost, not a one-off.
const MAX_PERSONA = 500;
const MAX_NOTES = 2000;
const MAX_TAGS = 10;
const MAX_TAG_LEN = 60;

// Returns tracks with their courses nested, each course carrying both its own
// override (may be null) and the value actually in effect. The UI needs both:
// one to populate the edit box, the other to show "using the track default".
export const listTracksForTeaching = async () => {
  const tracks = await sql`
        SELECT t.track, t.label, t.teaching_persona, t.teaching_notes,
               t.updated_at, o.name AS updated_by_name
        FROM course_tracks t
        LEFT JOIN operators o ON o.operator_id = t.updated_by
        ORDER BY t.label`;

  const courses = await sql`
        SELECT c.course_id, c.track, c.order_in_track, c.title,
               c.teaching_persona, c.teaching_notes,
               COALESCE(c.teaching_persona, t.teaching_persona) AS effective_persona,
               COALESCE(c.teaching_notes,   t.teaching_notes)   AS effective_notes
        FROM courses c
        LEFT JOIN course_tracks t ON t.track = c.track
        ORDER BY c.track, c.order_in_track`;

  const byTrack = {};
  for (const c of courses) (byTrack[c.track] ??= []).push(c);

  return tracks.map((t) => ({ ...t, courses: byTrack[t.track] ?? [] }));
};

// An empty string means "cleared" and is stored as NULL, so callers only ever
// have to test one representation of "not set" — and on a course row, NULL is
// what makes it inherit again.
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

// Read-merge-write rather than dynamic SET clauses: a handful of rows edited
// from one screen by a handful of staff. The merged form is far easier to
// follow, and a lost-update race here isn't worth the machinery to prevent.
function merge(existing, changes) {
  const out = { ...existing };
  for (const [k, v] of Object.entries(changes)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export const updateTrackTeaching = async (track, operatorID, patch) => {
  const [existing] = await sql`
        SELECT teaching_persona, teaching_notes FROM course_tracks WHERE track = ${track}`;
  if (!existing) throw new HttpError(404, "No such track");

  const changes = {
    teaching_persona: cleanText(patch?.teaching_persona, "teaching_persona", MAX_PERSONA),
    teaching_notes: cleanText(patch?.teaching_notes, "teaching_notes", MAX_NOTES),
  };
  if (Object.values(changes).every((v) => v === undefined)) {
    throw new HttpError(400, "No valid fields to update");
  }

  const merged = merge(existing, changes);
  const [row] = await sql`
        UPDATE course_tracks SET
            teaching_persona = ${merged.teaching_persona},
            teaching_notes   = ${merged.teaching_notes},
            updated_by       = ${operatorID ?? null},
            updated_at       = NOW()
        WHERE track = ${track}
        RETURNING track, label, teaching_persona, teaching_notes, updated_at`;
  return row;
};

// Setting both fields to empty clears the override, and the course goes back to
// inheriting its track. That is the intended way to undo one — there is no
// separate "reset" verb to get out of step with this.
export const updateCourseOverride = async (courseId, patch) => {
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

  const merged = merge(existing, changes);
  const [row] = await sql`
        UPDATE courses c SET
            teaching_persona = ${merged.teaching_persona},
            teaching_notes   = ${merged.teaching_notes},
            skills_taught    = ${merged.skills_taught},
            prerequisites    = ${merged.prerequisites}
        WHERE c.course_id = ${courseId}
        RETURNING c.course_id, c.track, c.order_in_track, c.title,
                  c.teaching_persona, c.teaching_notes,
                  c.skills_taught, c.prerequisites`;

  // The UI shows what's in effect, which after clearing an override is the
  // track's value — so resolve it here rather than making the client re-fetch.
  const [track] = await sql`
        SELECT teaching_persona, teaching_notes FROM course_tracks WHERE track = ${row.track}`;
  return {
    ...row,
    effective_persona: row.teaching_persona ?? track?.teaching_persona ?? null,
    effective_notes: row.teaching_notes ?? track?.teaching_notes ?? null,
  };
};
