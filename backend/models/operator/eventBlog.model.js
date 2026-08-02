import { sql } from "../../helpers/db.js";
import { generateBlogFromPhotos, MODEL } from "../../helpers/aiBlog.js";
import { resolveEventPhotoUrl } from "../../helpers/uploadFile.js";

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ── Consent boundary ─────────────────────────────────────────────────────
//
// This is the single definition of "a photo we are allowed to publish".
// Everything that leaves the organisation — the AI payload and the public
// page — goes through it. Deliberately one expression in one file rather
// than a condition repeated at each call site, because the failure mode
// here is publishing a photo of someone who said no, and that is not the
// kind of thing to leave to whoever writes the next query.
//
// Three separate things must all be true:
//   consent_ok               the UPLOADER agreed to appear publicly
//   subject_consent_attested the uploader confirmed everyone IN the photo did
//   excluded_by_operator     the operator hasn't dropped it
//
// The first two are different questions. A volunteer who consented for
// themselves cannot answer for the people in their group shot, which is why
// the attestation exists as its own column rather than being folded in.
const USABLE_PHOTO = sql`(
  p.consent_ok = TRUE
  AND p.subject_consent_attested = TRUE
  AND p.excluded_by_operator = FALSE
)`;

const resolvePhotoRows = (rows, expiresIn = 300) =>
  Promise.all(
    rows.map(async (row) => ({
      ...row,
      url: await resolveEventPhotoUrl(row, expiresIn),
    }))
  );

/**
 * All photos for an event, including ones that may NOT be published.
 * Operator-only: the non-usable ones are returned so the picker can show
 * them locked with a reason, rather than silently presenting a shorter
 * list the operator can't explain.
 */
export const getPhotosForOperator = async (operatorID, eventID) => {
  const rows = await sql`
    SELECT
      p.photo_id, p.event_id, p.url, p.caption, p.uploader_role,
      p.consent_ok, p.subject_consent_attested, p.excluded_by_operator, p.created_at,
      ${USABLE_PHOTO} AS usable
    FROM event_photos p
    JOIN events e ON e.event_id = p.event_id
    WHERE p.event_id = ${eventID} AND e.operator_id = ${operatorID}
    ORDER BY p.created_at ASC, p.photo_id ASC;
  `;
  return resolvePhotoRows(rows);
};

/** Only the photos that may be published. Used for the AI payload. */
export const getUsablePhotos = async (operatorID, eventID, photoIDs = null) => {
  let rows;
  if (Array.isArray(photoIDs) && photoIDs.length > 0) {
    rows = await sql`
      SELECT p.photo_id, p.url, p.caption
      FROM event_photos p
      JOIN events e ON e.event_id = p.event_id
      WHERE p.event_id = ${eventID}
        AND e.operator_id = ${operatorID}
        AND p.photo_id = ANY(${photoIDs})
        AND ${USABLE_PHOTO}
      ORDER BY p.created_at ASC, p.photo_id ASC;
    `;
  } else {
    rows = await sql`
      SELECT p.photo_id, p.url, p.caption
      FROM event_photos p
      JOIN events e ON e.event_id = p.event_id
      WHERE p.event_id = ${eventID}
        AND e.operator_id = ${operatorID}
        AND ${USABLE_PHOTO}
      ORDER BY p.created_at ASC, p.photo_id ASC;
    `;
  }
  return resolvePhotoRows(rows, 600);
};

export const getBlogByEvent = async (operatorID, eventID) => {
  const [row] = await sql`
    SELECT b.*, e.title AS event_title, e.start_ts, e.location
    FROM event_blogs b
    JOIN events e ON e.event_id = b.event_id
    WHERE b.event_id = ${eventID} AND e.operator_id = ${operatorID};
  `;
  return row ?? null;
};

/**
 * Compiles the event photos into a private, human-editable draft. Generation
 * is deliberately separate from publication; the operator must review and
 * explicitly publish through setPublished().
 */
export const generateBlog = async (
  operatorID,
  eventID,
  photoIDs = null,
  { instructions = "", currentDraft = null } = {}
) => {
  const [event] = await sql`
    SELECT event_id, title, description, location, start_ts, end_ts, interest_tags
    FROM events WHERE event_id = ${eventID} AND operator_id = ${operatorID};
  `;
  if (!event) throw new HttpError(404, "Event not found");

  const photos = await getUsablePhotos(operatorID, eventID, photoIDs);
  if (photos.length === 0) {
    throw new HttpError(
      422,
      "No photos with consent are available for this event, so there is nothing to write from."
    );
  }

  const draft = await generateBlogFromPhotos(event, photos, {
    instructions,
    currentDraft,
  });
  const usedAI = draft.generationMode === "ai";

  const [row] = await sql`
    INSERT INTO event_blogs
      (event_id, operator_id, title, intro, body, closing, hero_photo_id,
       status, ai_generated, ai_model, edited_by_operator, published_at)
    VALUES
      (${eventID}, ${operatorID}, ${draft.title}, ${draft.intro},
       ${JSON.stringify(draft.body)}::jsonb, ${draft.closing},
       ${photos[0]?.photo_id ?? null}, 'draft', ${usedAI},
       ${usedAI ? MODEL : "demo-fallback"}, FALSE, NULL)
    ON CONFLICT (event_id) DO UPDATE SET
      operator_id        = EXCLUDED.operator_id,
      title              = EXCLUDED.title,
      intro              = EXCLUDED.intro,
      body               = EXCLUDED.body,
      closing            = EXCLUDED.closing,
      hero_photo_id      = EXCLUDED.hero_photo_id,
      status             = 'draft',
      published_at       = NULL,
      ai_generated       = EXCLUDED.ai_generated,
      ai_model           = EXCLUDED.ai_model,
      edited_by_operator = FALSE,
      updated_at         = NOW()
    RETURNING *;
  `;
  return row;
};

// Same allowlist approach as editAnnouncement and editCalendarEvent: the
// KEYS of an incoming body are attacker-controlled, so column names can
// never be interpolated from them.
const EDITABLE_COLUMNS = ["title", "intro", "body", "closing", "hero_photo_id"];

export const updateBlog = async (operatorID, blogID, fields = {}) => {
  if (fields.hero_photo_id != null) {
    const [hero] = await sql`
      SELECT p.photo_id
      FROM event_photos p
      JOIN event_blogs b ON b.event_id = p.event_id
      JOIN events e ON e.event_id = b.event_id
      WHERE b.blog_id = ${blogID}
        AND p.photo_id = ${fields.hero_photo_id}
        AND e.operator_id = ${operatorID}
        AND ${USABLE_PHOTO};
    `;
    if (!hero) throw new HttpError(400, "Hero photo is not publishable for this event");
  }

  const setClauses = [];
  const values = [];

  Object.entries(fields).forEach(([key, value]) => {
    if (!EDITABLE_COLUMNS.includes(key)) return;
    values.push(key === "body" ? JSON.stringify(value ?? []) : value);
    setClauses.push(`${key} = $${values.length}${key === "body" ? "::jsonb" : ""}`);
  });

  if (setClauses.length === 0) {
    throw new HttpError(400, "No editable fields supplied");
  }

  // Any operator edit clears the "purely AI-generated" claim, so the UI can
  // stop presenting the text as untouched machine output.
  values.push(blogID);
  const blogParam = values.length;
  values.push(operatorID);
  const operatorParam = values.length;
  const text = `
    UPDATE event_blogs
    SET ${setClauses.join(", ")}, edited_by_operator = TRUE, updated_at = NOW()
    WHERE blog_id = $${blogParam}
      AND EXISTS (
        SELECT 1 FROM events e
        WHERE e.event_id = event_blogs.event_id
          AND e.operator_id = $${operatorParam}
      )
    RETURNING *;
  `;

  const [row] = await sql.unsafe(text, values);
  if (!row) throw new HttpError(404, "Blog not found");
  return row;
};

export const setPublished = async (operatorID, blogID, publish) => {
  const [row] = await sql`
    UPDATE event_blogs
    SET status       = ${publish ? "published" : "draft"},
        published_at = ${publish ? sql`NOW()` : null},
        updated_at   = NOW()
    WHERE blog_id = ${blogID}
      AND EXISTS (
        SELECT 1 FROM events e
        WHERE e.event_id = event_blogs.event_id
          AND e.operator_id = ${operatorID}
      )
    RETURNING *;
  `;
  if (!row) throw new HttpError(404, "Blog not found");
  return row;
};

/** Operator drops or restores a photo without destroying the upload. */
export const setPhotoExcluded = async (operatorID, photoID, excluded) => {
  const [row] = await sql`
    UPDATE event_photos
    SET excluded_by_operator = ${excluded}
    WHERE photo_id = ${photoID}
      AND EXISTS (
        SELECT 1 FROM events e
        WHERE e.event_id = event_photos.event_id
          AND e.operator_id = ${operatorID}
      )
    RETURNING photo_id, excluded_by_operator;
  `;
  if (!row) throw new HttpError(404, "Photo not found");
  return row;
};
