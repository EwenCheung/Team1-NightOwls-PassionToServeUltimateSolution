import { sql } from "../../helpers/db.js";
import { resolveEventPhotoUrl } from "../../helpers/uploadFile.js";

// ── The public boundary ──────────────────────────────────────────────────
//
// Every query in this file is read by people with no account, no session
// and no relationship to the organisation. Two rules hold throughout:
//
//   1. status = 'published' — a draft must never be readable here. It is
//      applied in the WHERE clause of each query rather than filtered in
//      JavaScript, so there is no path where forgetting a check leaks one.
//   2. Photos require consent_ok AND subject_consent_attested AND NOT
//      excluded_by_operator, matching USABLE_PHOTO in
//      operator/eventBlog.model.js. A photo of someone who did not consent
//      must not appear on an open page. The two consent columns answer
//      different questions (did the uploader agree, and did the people in
//      the frame agree) and both are required.
//
// Nothing here returns uploader identities, attendee lists, registration
// data, or any operator/beneficiary/volunteer personal data. The only
// person-shaped field exposed is the organiser's display name.

const PUBLISHED = sql`b.status = 'published'`;

/** Published posts, newest first. Card-sized payload only. */
export const listPublished = async (page = 1, numPerPage = 9) => {
  const limit = Math.min(Math.max(Number(numPerPage) || 9, 1), 50);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;

  const rows = await sql`
    SELECT
      b.blog_id, b.title, b.intro, b.published_at,
      e.title AS event_title, e.start_ts, e.location,
      hero.url AS hero_url
    FROM event_blogs b
    JOIN events e ON e.event_id = b.event_id
    LEFT JOIN event_photos hero
     ON hero.photo_id = b.hero_photo_id
     AND hero.consent_ok = TRUE
     AND hero.subject_consent_attested = TRUE
     AND hero.excluded_by_operator = FALSE
    WHERE ${PUBLISHED}
    ORDER BY b.published_at DESC
    LIMIT ${limit} OFFSET ${offset};
  `;

  const [{ count }] = await sql`
    SELECT COUNT(*)::int AS count FROM event_blogs b WHERE ${PUBLISHED};
  `;

  const data = await Promise.all(rows.map(async (row) => ({
    ...row,
    hero_url: await resolveEventPhotoUrl({ url: row.hero_url }, 120),
  })));

  return {
    data,
    page: Math.max(Number(page) || 1, 1),
    numPerPage: limit,
    total: count,
    totalPages: Math.max(Math.ceil(count / limit), 1),
  };
};

/**
 * One published post, with its publishable photos.
 *
 * Returns null for a draft or a missing id alike. The controller turns both
 * into a 404 rather than a 403, so the existence of an unpublished draft
 * isn't disclosed to someone probing ids.
 */
export const getPublishedById = async (blogID) => {
  const id = Number(blogID);
  if (!Number.isInteger(id)) return null;

  const [blog] = await sql`
    SELECT
      b.blog_id, b.title, b.intro, b.body, b.closing, b.published_at,
      b.ai_generated, b.ai_model, b.edited_by_operator,
      e.event_id, e.title AS event_title, e.start_ts, e.location,
      o.name AS organiser_name
    FROM event_blogs b
    JOIN events e ON e.event_id = b.event_id
    LEFT JOIN operators o ON o.operator_id = b.operator_id
    WHERE b.blog_id = ${id} AND ${PUBLISHED};
  `;
  if (!blog) return null;

  const photos = await sql`
    SELECT photo_id, url
    FROM event_photos
    WHERE event_id = ${blog.event_id}
      AND consent_ok = TRUE
      AND subject_consent_attested = TRUE
      AND excluded_by_operator = FALSE
    ORDER BY created_at ASC, photo_id ASC;
  `;

  const resolvedPhotos = await Promise.all(
    photos.map(async (photo) => ({
      ...photo,
      url: await resolveEventPhotoUrl(photo, 120),
    }))
  );

  return { ...blog, photos: resolvedPhotos };
};
