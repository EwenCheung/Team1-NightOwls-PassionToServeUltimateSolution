import { sql } from "../../helpers/db.js";
import {
  getEventPhotoUrl,
  removeEventPhoto,
  resolveEventPhotoUrl,
  uploadEventPhoto as uploadEventPhotoObject,
} from "../../helpers/uploadFile.js";

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const MAX_PHOTOS_PER_USER_PER_EVENT = 5;

// Shared by the beneficiary and volunteer upload routes. The two roles
// differ only in which table records their attendance and consent, so the
// difference is isolated to this one lookup rather than duplicated into two
// near-identical model files.
const ATTENDANCE = {
  beneficiary: {
    // Returns the uploader's photo_consent for this event, or no row at all
    // if they never signed up.
    lookup: (userID, eventID) => sql`
      SELECT photo_consent
      FROM registrations
      WHERE beneficiary_id = ${userID}
        AND event_id = ${eventID};
    `,
    notSignedUp: "You can only add photos to an event you took part in.",
  },
  volunteer: {
    lookup: (userID, eventID) => sql`
      SELECT photo_consent
      FROM volunteer_assignments
      WHERE volunteer_id = ${userID}
        AND event_id = ${eventID};
    `,
    notSignedUp: "You can only add photos to an event you were assigned to.",
  },
};

// Deliberately no `operator` entry. Uploading is for the people who were at
// the event; the operator's job here is to review what came in and decide
// what gets published, which they do from the Blog tab. If operator upload
// is ever wanted, it needs a lookup keyed on owning the event (there is no
// signup row for staff) and a decision about what consent_ok means for a
// photo the organisation took of itself.

/**
 * Accepts a photo from a participant or volunteer.
 *
 * Two consent facts are recorded, and they answer different questions:
 *
 *   consent_ok               — snapshotted from the uploader's own
 *                              photo_consent for this event. Whether THEY
 *                              agreed to appear publicly.
 *   subject_consent_attested — the uploader ticked "everyone in this photo
 *                              is happy to appear publicly". Whether the
 *                              PEOPLE IN THE FRAME agreed.
 *
 * Neither is inferred from the other. A photo needs both plus operator
 * approval before it can be published or sent to the AI.
 *
 * The upload is never refused for lacking consent — the photo is still
 * stored, just marked unusable. Refusing would push people to share photos
 * some other way, where none of this applies.
 */
export const uploadEventPhoto = async ({
  role,
  userID,
  eventID,
  file,
  caption = null,
  attested = false,
}) => {
  const config = ATTENDANCE[role];
  if (!config) throw new HttpError(400, "Unknown uploader role");
  if (!file) throw new HttpError(400, "No photo was uploaded");
  const cleanCaption = typeof caption === "string" ? caption.trim() : "";
  if (cleanCaption.length > 500) {
    throw new HttpError(400, "Photo reflection must be 500 characters or fewer");
  }

  const [event] = await sql`
    SELECT event_id, end_ts FROM events WHERE event_id = ${eventID};
  `;
  if (!event) throw new HttpError(404, "Event not found");
  if (new Date(event.end_ts) >= new Date()) {
    throw new HttpError(409, "Photos can only be added after the event has ended.");
  }

  // MVP rule: a registration or volunteer assignment is enough. Attendance
  // does not need to be separately marked before someone can share photos.
  // This still prevents unrelated accounts from adding photos to the event.
  const [attendance] = await config.lookup(userID, eventID);
  if (!attendance) throw new HttpError(403, config.notSignedUp);

  const [{ count }] = await sql`
    SELECT COUNT(*)::int AS count
    FROM event_photos
    WHERE event_id = ${eventID}
      AND uploader_role = ${role}
      AND uploader_id = ${userID};
  `;
  if (count >= MAX_PHOTOS_PER_USER_PER_EVENT) {
    throw new HttpError(
      409,
      `You can add up to ${MAX_PHOTOS_PER_USER_PER_EVENT} photos for each event.`
    );
  }

  const photoReference = await uploadEventPhotoObject(file, eventID);
  let row;
  try {
    [row] = await sql`
      INSERT INTO event_photos
        (event_id, url, caption, uploader_role, uploader_id,
         consent_ok, subject_consent_attested)
      VALUES
        (${eventID}, ${photoReference}, ${cleanCaption || null}, ${role}, ${userID},
         ${attendance.photo_consent === true}, ${attested === true})
      RETURNING photo_id, url, caption, consent_ok,
                subject_consent_attested, created_at;
    `;
  } catch (error) {
    // Do not leave an untracked object behind when the metadata insert fails.
    await removeEventPhoto(photoReference).catch(() => {});
    throw error;
  }

  return {
    ...row,
    url: await getEventPhotoUrl(photoReference),
    usable: row.consent_ok && row.subject_consent_attested,
  };
};

/**
 * The uploader's own photos for an event.
 *
 * Deliberately not everyone's: someone who uploaded three photos should be
 * able to see and remove their own, but a participant has no reason to
 * browse the whole event's uploads. That view belongs to the operator.
 */
export const getMyEventPhotos = async (role, userID, eventID) => {
  const rows = await sql`
    SELECT photo_id, url, caption, consent_ok,
           subject_consent_attested, excluded_by_operator, created_at,
           (consent_ok AND subject_consent_attested AND NOT excluded_by_operator) AS usable
    FROM event_photos
    WHERE event_id = ${eventID}
      AND uploader_role = ${role}
      AND uploader_id = ${userID}
    ORDER BY created_at DESC;
  `;
  return Promise.all(
    rows.map(async (row) => ({ ...row, url: await resolveEventPhotoUrl(row) }))
  );
};

/** Uploaders can withdraw a photo they added. Ownership is enforced here. */
export const deleteMyPhoto = async (role, userID, photoID) => {
  const [owned] = await sql`
    SELECT photo_id, url
    FROM event_photos
    WHERE photo_id = ${photoID}
      AND uploader_role = ${role}
      AND uploader_id = ${userID};
  `;
  if (!owned) throw new HttpError(404, "Photo not found");

  // Delete the private object first. Privacy wins over retaining a metadata
  // row if the subsequent database operation encounters a transient error.
  await removeEventPhoto(owned.url);

  const [row] = await sql`
    DELETE FROM event_photos
    WHERE photo_id = ${photoID}
      AND uploader_role = ${role}
      AND uploader_id = ${userID}
    RETURNING photo_id;
  `;
  return row;
};

/**
 * Change the uploader's photo consent for an event after the fact.
 *
 * Also rewrites consent_ok on the photos they have already uploaded, which
 * is the one place the snapshot is deliberately updated: this is the person
 * themselves changing their own mind, not a background join silently
 * altering provenance.
 *
 * Note this only affects photos THEY uploaded. Withdrawing consent cannot
 * retract someone else's photo that happens to include them — that needs a
 * human, and the operator can exclude any photo at any time.
 */
export const setPhotoConsent = async (role, userID, eventID, consent) => {
  const value = consent === true;

  if (role === "beneficiary") {
    await sql`
      UPDATE registrations SET photo_consent = ${value}
      WHERE beneficiary_id = ${userID} AND event_id = ${eventID};
    `;
  } else if (role === "volunteer") {
    await sql`
      UPDATE volunteer_assignments SET photo_consent = ${value}
      WHERE volunteer_id = ${userID} AND event_id = ${eventID};
    `;
  } else {
    throw new HttpError(400, "Unknown uploader role");
  }

  await sql`
    UPDATE event_photos SET consent_ok = ${value}
    WHERE event_id = ${eventID}
      AND uploader_role = ${role}
      AND uploader_id = ${userID};
  `;

  return { event_id: Number(eventID), photo_consent: value };
};
