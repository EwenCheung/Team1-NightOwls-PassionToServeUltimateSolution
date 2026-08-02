import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

export const getEvents = async (page, numPerPage, beneficiaryID) => {
  const offset = numPerPage * (page - 1);

  const [{ total }] = await sql/*sql*/ `
    SELECT COUNT(*)::int AS total
    FROM events e
    WHERE e.end_ts >= CURRENT_DATE AND e.is_published = true;
  `;

  const rows = await sql/*sql*/ `
    SELECT
      e.event_id,
      e.operator_id,
      e.title,
      e.subheader,
      e.description,
      e.location,
      e.start_ts,
      e.end_ts,
      e.poster,
      e.category,
      e.interest_tags,
      e.signup_link,
      e.max_signups,
      e.num_signups,
      e.created_at,
      e.updated_at,
      e.num_favourites,
      e.form_id,
      c.name,

      c.picture,
      c.email,
      fl.beneficiary_id AS followed_beneficiary_id,
      fl.followed_at,
      fv.favourited_at,
      r.registered_at,
      r.present
    FROM events e
    JOIN operators c ON e.operator_id = c.operator_id
    LEFT JOIN beneficiaries b ON b.beneficiary_id = ${beneficiaryID}
    LEFT JOIN follows fl ON e.operator_id = fl.operator_id AND fl.beneficiary_id = ${beneficiaryID}
    LEFT JOIN favourites fv ON fv.event_id = e.event_id AND fv.beneficiary_id = ${beneficiaryID}
    LEFT JOIN registrations r ON r.event_id = e.event_id AND r.beneficiary_id = ${beneficiaryID}
    WHERE e.end_ts >= CURRENT_DATE AND e.is_published = true
    ORDER BY
      CASE WHEN e.interest_tags IS NOT NULL AND (
        e.interest_tags && COALESCE(b.interests, ARRAY[]::text[])
        OR e.interest_tags && COALESCE(b.activity_tags, ARRAY[]::text[])
      ) THEN 0 ELSE 1 END,
      e.end_ts
    LIMIT ${numPerPage}
    OFFSET ${offset};
  `;

  return {
    data: rows,
    page,
    numPerPage,
    total,
    totalPages: Math.ceil(total / numPerPage),
    hasNext: offset + rows.length < total,
  };
};

export const getEventsFiltered = async (
  startDate,
  endDate,
  beneficiaryID,
  filterByFollows,
  searchWord,
  page = 1,
  numPerPage = 6,
  interestTags
) => {
  const whereClauses = [`e.end_ts >= CURRENT_DATE`, `e.is_published = true`];
  const params = [];
  let i = 1;

  if (startDate && endDate) {
    whereClauses.push(`
      e.start_ts < ($${i}::date + INTERVAL '1 day')
      AND e.end_ts >= $${i + 1}::date
    `);
    params.push(endDate, startDate);
    i += 2;
  } else if (startDate) {
    whereClauses.push(`e.end_ts >= $${i}::date`);
    params.push(startDate);
    i += 1;
  } else if (endDate) {
    whereClauses.push(`e.start_ts < ($${i}::date + INTERVAL '1 day')`);
    params.push(endDate);
    i += 1;
  }

  if (filterByFollows) {
    whereClauses.push(
      `e.operator_id IN (SELECT operator_id FROM follows WHERE beneficiary_id = $${i})`
    );
    params.push(beneficiaryID);
    i += 1;
  }

  if (Array.isArray(interestTags) && interestTags.length > 0) {
    whereClauses.push(`e.interest_tags && $${i}`);
    params.push(sql.array(interestTags));
    i += 1;
  }

  let orderClause = `e.end_ts`;
  if (searchWord) {
    const like = `%${searchWord}%`;
    whereClauses.push(`(e.title ILIKE $${i} OR e.description ILIKE $${i})`);
    orderClause = `
      CASE WHEN e.title ILIKE $${i} THEN 1 ELSE 2 END,
      e.end_ts
    `;
    params.push(like);
    i += 1;
  }
  const offset = numPerPage * (page - 1);
  const totalSql = `
    SELECT COUNT(*)::int AS total
    FROM events e
    JOIN operators c ON e.operator_id = c.operator_id
    WHERE ${whereClauses.join(" AND ")}
  `;
  const [{ total }] = await sql.unsafe(totalSql, params);
  const paramsWithJoins = [...params, beneficiaryID, beneficiaryID, beneficiaryID, beneficiaryID];
  const pFl = i;
  const pFv = i + 1;
  const pR = i + 2;
  const pB = i + 3;

  const dataSql = `
    SELECT
      e.event_id,
      e.operator_id,
      e.title,
      e.subheader,
      e.description,
      e.location,
      e.start_ts,
      e.end_ts,
      e.poster,
      e.category,
      e.interest_tags,
      e.signup_link,
      e.max_signups,
      e.num_signups,
      e.created_at,
      e.updated_at,
      e.num_favourites,
      e.form_id,
      c.name,

      c.picture,
      c.email,
      fl.beneficiary_id AS followed_beneficiary_id,
      fl.followed_at,
      fv.favourited_at,
      r.registered_at,
      r.present
    FROM events e
    JOIN operators c ON e.operator_id = c.operator_id
    LEFT JOIN follows fl
      ON e.operator_id = fl.operator_id AND fl.beneficiary_id = $${pFl}
    LEFT JOIN favourites fv
      ON fv.event_id = e.event_id AND fv.beneficiary_id = $${pFv}
    LEFT JOIN registrations r
      ON r.event_id = e.event_id AND r.beneficiary_id = $${pR}
    LEFT JOIN beneficiaries b
      ON b.beneficiary_id = $${pB}
    WHERE ${whereClauses.join(" AND ")}
    ORDER BY
      CASE WHEN e.interest_tags IS NOT NULL AND (
        e.interest_tags && COALESCE(b.interests, ARRAY[]::text[])
        OR e.interest_tags && COALESCE(b.activity_tags, ARRAY[]::text[])
      ) THEN 0 ELSE 1 END,
      ${orderClause}
    LIMIT ${numPerPage}
    OFFSET ${offset};
  `;

  const rows = await sql.unsafe(dataSql, paramsWithJoins);

  return {
    data: rows,
    page,
    numPerPage,
    total,
    totalPages: Math.ceil(total / numPerPage),
    hasNext: offset + rows.length < total,
  };
};

// photoConsent defaults to false, deliberately. Consent to appear on a
// publicly readable page has to be given, not assumed from silence — and an
// older client that doesn't send the field must never be read as a yes.
export const signUpEvent = async (beneficiaryID, eventID, response_id, photoConsent = false) => {
  const checkRegistration = await sql`
    SELECT registered_at FROM registrations
    WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID};
  `;
  if (checkRegistration.length > 0) {
    throw new HttpError(409, "Beneficiary is already registered for this event");
  }

  const event = await sql`
        SELECT num_signups, max_signups, is_published
        FROM events
        WHERE event_id = ${eventID};
    `;

  if (!event || event.length === 0) {
    throw new HttpError(404, "Event not found");
  }

  const { num_signups, max_signups, is_published } = event[0];

  if (!is_published) {
    throw new HttpError(403, "This event is not open for sign-up yet");
  }

  if (max_signups !== null) {
    if (num_signups >= max_signups) {
      throw new HttpError(400, "Event is full");
    }
  }

  const response = await sql`
        INSERT INTO registrations (beneficiary_id, event_id, response_id, photo_consent)
        VALUES (${beneficiaryID}, ${eventID}, ${response_id ?? null}, ${photoConsent === true})
        RETURNING *`;

  await sql`
        UPDATE events
        SET num_signups = num_signups + 1
        WHERE event_id = ${eventID};
    `;
  return response;
};

export const unSignUpEvent = async (beneficiaryID, eventID) => {
  const registration = await sql`
        SELECT * FROM registrations
        WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID};
    `;
  if (!registration || registration.length === 0) {
    throw new HttpError(400, "Beneficiary is not registered for this event");
  }

  await sql`
        DELETE FROM registrations
        WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID}
        RETURNING *;`;

  await sql`
        UPDATE events
        SET num_signups = num_signups - 1
        WHERE event_id = ${eventID} AND num_signups > 0;
    `;
  return { success: true };
};

export const favouriteEvent = async (beneficiaryID, eventID) => {
  const checkEvent = await sql`
        SELECT * FROM events
        WHERE event_id = ${eventID};
    `;
  if (!checkEvent || checkEvent.length === 0) {
    throw new HttpError(404, "Event not found");
  }

  const checkFavourite = await sql`
        SELECT * FROM favourites
        WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID};
    `;
  if (checkFavourite && checkFavourite.length > 0) {
    throw new HttpError(409, "Beneficiary has already favourited this event");
  }
  const response = await sql`
        INSERT INTO favourites (beneficiary_id, event_id)
        VALUES (${beneficiaryID}, ${eventID})
        RETURNING *`;

  await sql`
        UPDATE events
        SET num_favourites = num_favourites + 1
        WHERE event_id = ${eventID};
    `;
  return response;
};

export const unfavouriteEvent = async (beneficiaryID, eventID) => {
  const checkFavourite = await sql`
        SELECT * FROM favourites
        WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID};
    `;
  if (!checkFavourite || checkFavourite.length === 0) {
    throw new HttpError(400, "Beneficiary has not favourited this event");
  }
  await sql`
        DELETE FROM favourites
        WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID}
        RETURNING *;`;
  await sql`
        UPDATE events
        SET num_favourites = num_favourites - 1
        WHERE event_id = ${eventID} AND num_favourites > 0;
    `;
  return { success: true };
};

export const getEventByID = async (event_id) => {
  const response = await sql`
        SELECT * FROM events
        WHERE event_id = ${event_id} AND is_published = true;`;
  return response;
};

// beneficiaryID is optional — when supplied, each row also carries this
// beneficiary's registration state so the calendar's event modal can show
// a Join/Leave button and a participant count without a second request.
/**
 * Events this beneficiary attended that finished recently, for the "add your
 * photos" prompt on the home page.
 *
 * Without a prompt the uploader is effectively undiscoverable: it lives
 * inside an event popup, and nobody navigates back through a calendar to
 * find an event that already happened.
 *
 * 30 days is a guess at how long a photo still feels worth sharing. Long
 * enough to catch someone who only opens the app occasionally, short enough
 * that the prompt doesn't become permanent furniture.
 */
export const getRecentAttendedEvents = async (beneficiaryID) => {
  return sql`
    SELECT
      e.event_id, e.title, e.start_ts, e.end_ts, e.location,
      COUNT(p.photo_id)::int AS my_photo_count
    FROM registrations r
    JOIN events e ON e.event_id = r.event_id
    LEFT JOIN event_photos p
      ON p.event_id = e.event_id
     AND p.uploader_role = 'beneficiary'
     AND p.uploader_id = ${beneficiaryID}
    WHERE r.beneficiary_id = ${beneficiaryID}
      AND e.end_ts < NOW()
      AND e.end_ts > NOW() - interval '30 days'
    GROUP BY e.event_id, e.title, e.start_ts, e.end_ts, e.location
    ORDER BY e.end_ts DESC;
  `;
};

export const getEventCalendarByMonth = async (year, month, beneficiaryID = null) => {
  if (month < 1 || month > 12) {
    throw new HttpError(400, "month can only be between 1-12");
  }
  const currentYear = new Date().getFullYear();
  if (year < currentYear || year > currentYear + 1) {
    throw new HttpError(400, "year limited to current or next year");
  }
  const response = await sql`
    SELECT
      'event'::text AS source,
      e.event_id AS source_id,
      e.event_id,
      e.title,
      e.location,
      COALESCE(e.subheader, e.description) AS description,
      e.start_ts,
      e.end_ts,
      e.category,
      e.interest_tags,
      e.num_signups,
      e.max_signups,
      e.form_id,
      r.registered_at,

      c.operator_id,
      c.name AS operator_name
    FROM events e
    JOIN operators c ON c.operator_id = e.operator_id
    LEFT JOIN registrations r
      ON r.event_id = e.event_id AND r.beneficiary_id = ${beneficiaryID}
    WHERE e.start_ts <= make_date(${year}, ${month}, 1) + interval '1 month' - interval '1 day'
    AND e.end_ts >= make_date(${year}, ${month}, 1)
    AND e.is_published = true
    ORDER BY start_ts;
  `;
  return response;
};
