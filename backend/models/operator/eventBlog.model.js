import { sql } from "../../helpers/db.js";
import { generateBlogFromPhotos, MODEL } from "../../helpers/aiBlog.js";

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
  consent_ok = TRUE
  AND subject_consent_attested = TRUE
  AND excluded_by_operator = FALSE
)`;

/**
 * All photos for an event, including ones that may NOT be published.
 * Operator-only: the non-usable ones are returned so the picker can show
 * them locked with a reason, rather than silently presenting a shorter
 * list the operator can't explain.
 */
export const getPhotosForOperator = async (eventID) => {
  return sql`
    SELECT
      photo_id, event_id, url, caption, uploader_role,
      consent_ok, subject_consent_attested, excluded_by_operator, created_at,
      ${USABLE_PHOTO} AS usable
    FROM event_photos
    WHERE event_id = ${eventID}
    ORDER BY created_at ASC, photo_id ASC;
  `;
};

/** Only the photos that may be published. Used for the AI payload. */
export const getUsablePhotos = async (eventID, photoIDs = null) => {
  if (Array.isArray(photoIDs) && photoIDs.length > 0) {
    return sql`
      SELECT photo_id, url, caption
      FROM event_photos
      WHERE event_id = ${eventID}
        AND photo_id = ANY(${photoIDs})
        AND ${USABLE_PHOTO}
      ORDER BY created_at ASC, photo_id ASC;
    `;
  }
  return sql`
    SELECT photo_id, url, caption
    FROM event_photos
    WHERE event_id = ${eventID} AND ${USABLE_PHOTO}
    ORDER BY created_at ASC, photo_id ASC;
  `;
};

export const getBlogByEvent = async (eventID) => {
  const [row] = await sql`
    SELECT b.*, e.title AS event_title, e.start_ts, e.location
    FROM event_blogs b
    JOIN events e ON e.event_id = b.event_id
    WHERE b.event_id = ${eventID};
  `;
  return row ?? null;
};

/**
 * Generates a draft recap and saves it, overwriting any existing DRAFT for
 * this event.
 *
 * Regenerating a PUBLISHED post is refused. Silently replacing live public
 * text with a fresh generation is the kind of surprise that erodes trust in
 * the tool; unpublishing first is one extra click and makes the
 * consequence explicit.
 */
export const generateBlog = async (operatorID, eventID, photoIDs = null) => {
  const [event] = await sql`
    SELECT event_id, title, description, location, start_ts, interest_tags
    FROM events WHERE event_id = ${eventID};
  `;
  if (!event) throw new HttpError(404, "Event not found");

  const existing = await getBlogByEvent(eventID);
  if (existing?.status === "published") {
    throw new HttpError(
      409,
      "This event's blog is already published. Unpublish it first if you want to regenerate."
    );
  }

  const photos = await getUsablePhotos(eventID, photoIDs);
  if (photos.length === 0) {
    throw new HttpError(
      422,
      "No photos with consent are available for this event, so there is nothing to write from."
    );
  }

  // Throws on provider failure. Nothing below runs, so an existing draft
  // survives a failed regeneration untouched.
  const draft = await generateBlogFromPhotos(event, photos);

  const [row] = await sql`
    INSERT INTO event_blogs
      (event_id, operator_id, title, intro, body, closing, hero_photo_id,
       status, ai_generated, ai_model, edited_by_operator)
    VALUES
      (${eventID}, ${operatorID}, ${draft.title}, ${draft.intro},
       ${JSON.stringify(draft.body)}::jsonb, ${draft.closing},
       ${photos[0]?.photo_id ?? null}, 'draft', TRUE, ${MODEL}, FALSE)
    ON CONFLICT (event_id) DO UPDATE SET
      operator_id        = EXCLUDED.operator_id,
      title              = EXCLUDED.title,
      intro              = EXCLUDED.intro,
      body               = EXCLUDED.body,
      closing            = EXCLUDED.closing,
      hero_photo_id      = EXCLUDED.hero_photo_id,
      ai_generated       = TRUE,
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
  const text = `
    UPDATE event_blogs
    SET ${setClauses.join(", ")}, edited_by_operator = TRUE, updated_at = NOW()
    WHERE blog_id = $${values.length}
    RETURNING *;
  `;

  const [row] = await sql.unsafe(text, values);
  if (!row) throw new HttpError(404, "Blog not found");
  return row;
};

export const setPublished = async (blogID, publish) => {
  const [row] = await sql`
    UPDATE event_blogs
    SET status       = ${publish ? "published" : "draft"},
        published_at = ${publish ? sql`NOW()` : null},
        updated_at   = NOW()
    WHERE blog_id = ${blogID}
    RETURNING *;
  `;
  if (!row) throw new HttpError(404, "Blog not found");
  return row;
};

/** Operator drops or restores a photo without destroying the upload. */
export const setPhotoExcluded = async (photoID, excluded) => {
  const [row] = await sql`
    UPDATE event_photos
    SET excluded_by_operator = ${excluded}
    WHERE photo_id = ${photoID}
    RETURNING photo_id, excluded_by_operator;
  `;
  if (!row) throw new HttpError(404, "Photo not found");
  return row;
};
