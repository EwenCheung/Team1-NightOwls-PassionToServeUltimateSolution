import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";
import { uploadAndGetUrl } from "../../helpers/uploadFile.js";
import { parse } from "json2csv";
import fs from "fs";

export const getEventByOperatorID = async (operator_id, page, numPerPage) => {
  const parsedPage = parseInt(page, 10);
  const parsedNumPerPage = parseInt(numPerPage, 10);
  const currentPage = isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
  const currentNumPerPage =
    isNaN(parsedNumPerPage) || parsedNumPerPage < 1 ? 10 : parsedNumPerPage;

  const offset = currentNumPerPage * (currentPage - 1);

  const [{ total }] = await sql`
        SELECT COUNT(*)::int AS total
        FROM events
        WHERE operator_id = ${operator_id};
    `;

  const rows = await sql`
        SELECT * FROM events
        WHERE operator_id = ${operator_id}
        ORDER BY start_ts DESC
        LIMIT ${currentNumPerPage}
        OFFSET ${offset};
    `;

  return {
    data: rows,
    page: currentPage,
    numPerPage: currentNumPerPage,
    total,
    totalPages: Math.ceil(total / currentNumPerPage),
    hasNext: offset + rows.length < total,
  };
};

function parseJsonArray(value) {
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export const insertEvent = async (event, file) => {
  const {
    operator_id,
    title,
    subheader,
    description,
    location,
    category,
    start_ts,
    end_ts,
    max_signups,
    signup_link,
    max_volunteers,
    skills_needed,
    languages_needed,
    interest_tags,
  } = event;
  const url = await uploadAndGetUrl(file);
  const response = await sql`
        INSERT INTO events (operator_id, title, subheader, description, location, category, start_ts, end_ts, poster, max_signups, signup_link, max_volunteers, skills_needed, languages_needed, interest_tags)
        VALUES (${operator_id}, ${title}, ${subheader}, ${description}, ${location}, ${category || null}, ${start_ts}, ${end_ts}, ${url}, ${max_signups}, ${signup_link}, ${max_volunteers || 0}, ${parseJsonArray(skills_needed)}, ${parseJsonArray(languages_needed)}, ${parseJsonArray(interest_tags)})
        RETURNING event_id;`;
  return response;
};

export const updateEvent = async (operatorID, event_id, eventData, file) => {
  const event = await getEventByID(event_id);
  if (!event || event.length === 0) {
    throw new HttpError(404, "No such event");
  }
  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
  const allowUpdateFields = [
    "title",
    "subheader",
    "description",
    "location",
    "category",
    "start_ts",
    "end_ts",
    "max_signups",
    "signup_link",
    "form_id",
    "max_volunteers",
    "skills_needed",
    "languages_needed",
    "interest_tags",
  ];
  const arrayFields = new Set(["skills_needed", "languages_needed", "interest_tags"]);
  const setClauses = [];
  const params = [];
  let i = 1;

  if (file) {
    const url = await uploadAndGetUrl(file);
    setClauses.push(`poster = '${url}'`);
  }

  for (const field of allowUpdateFields) {
    if (eventData[field] !== undefined) {
      setClauses.push(`${field} = $${i}`);
      params.push(arrayFields.has(field) ? parseJsonArray(eventData[field]) : eventData[field]);
      i++;
    }
  }

  if (setClauses.length === 0) {
    throw new HttpError(400, "No valid fields to update");
  }

  params.push(event_id);

  const sqlText = `
        UPDATE events
        SET ${setClauses.join(", ")}, updated_at = NOW()
        WHERE event_id = $${i}
        RETURNING event_id;`;

  const response = await sql.unsafe(sqlText, params);
  return response;
};

export const publishEvent = async (operatorID, event_id, announce = false) => {
  const event = await getEventByID(event_id);
  if (!event || event.length === 0) {
    throw new HttpError(404, "No such event");
  }
  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  const response = await sql`
        UPDATE events
        SET is_published = true, published_at = NOW(), updated_at = NOW()
        WHERE event_id = ${event_id}
        RETURNING *;`;

  // Optionally tell beneficiaries the event exists. Opt-in per publish
  // rather than automatic: publishing shouldn't silently broadcast to
  // every beneficiary, and an operator republishing after an edit rarely
  // wants a second "new event" message.
  //
  // Audience is all_beneficiaries, not event_participants — at publish
  // time nobody has registered yet, so a participants-targeted message
  // would reach zero people.
  if (announce) {
    const published = response[0];
    await createNewEventAnnouncement(operatorID, published);
  }

  return response;
};

// Builds the "new event" announcement. Kept separate so publishEvent stays
// readable and so this can be reused if auto-announce is ever triggered
// from elsewhere.
const createNewEventAnnouncement = async (operatorID, event) => {
  // announcements.title is VARCHAR(30) and event titles are VARCHAR(40),
  // so a naive "New event: {title}" can overflow and throw at runtime.
  const PREFIX = "New: ";
  const TITLE_MAX = 30;
  const room = TITLE_MAX - PREFIX.length;
  const eventTitle = event.title ?? "";
  const title =
    eventTitle.length <= room
      ? `${PREFIX}${eventTitle}`
      : `${PREFIX}${eventTitle.slice(0, room - 1)}…`;

  // description is VARCHAR(250).
  const parts = [`${eventTitle} is now open for sign-ups.`];
  if (event.location) parts.push(`Where: ${event.location}.`);
  if (event.start_ts) {
    parts.push(
      `When: ${new Date(event.start_ts).toLocaleDateString("en-SG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}.`
    );
  }
  const description = parts.join(" ").slice(0, 250);

  await sql`
        INSERT INTO announcements (operator_id, event_id, title, description, type, audience)
        VALUES (${operatorID}, ${event.event_id}, ${title}, ${description}, 'new_event', 'all_beneficiaries')`;
};

export const unpublishEvent = async (operatorID, event_id) => {
  const event = await getEventByID(event_id);
  if (!event || event.length === 0) {
    throw new HttpError(404, "No such event");
  }
  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  const response = await sql`
        UPDATE events
        SET is_published = false, published_at = NULL, updated_at = NOW()
        WHERE event_id = ${event_id}
        RETURNING *;`;
  return response;
};

export const deleteEvent = async (event_id, operatorID) => {
  const event = await getEventByID(event_id);
  if (!event || event.length === 0) {
    throw new HttpError(404, "No such event");
  }
  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  const response = await sql`
        DELETE FROM events
        WHERE event_id = ${event_id}
        RETURNING event_id;`;
  return response;
};

export const getEventByID = async (event_id) => {
  const response = await sql`
        SELECT * FROM events
        WHERE event_id = ${event_id};`;
  return response;
};

export const getLatestEvent = async (operatorID) => {
  const response = await sql`
        SELECT * FROM events
        WHERE operator_id = ${operatorID}
        ORDER BY updated_at DESC
        LIMIT 1;`;
  return response;
};

export const getRecentEvents = async (operatorID, numEvents) => {
  const limit = Number.parseInt(numEvents, 10);
  if (isNaN(limit) || limit <= 0) {
    throw new HttpError(400, "numEvents must be a positive integer");
  }

  const response = await sql`
        SELECT * FROM events
        WHERE operator_id = ${operatorID}
        ORDER BY updated_at DESC
        LIMIT ${numEvents};`;
  return response;
};

export const getOperatorEventByEventID = async (operatorID, event_id) => {
  const response = await sql`
        SELECT * FROM events
        WHERE event_id = ${event_id}
        ORDER BY start_ts;`;

  if (!response || response.length === 0) {
    throw new HttpError(404, "No such event");
  }
  if (response[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  return response;
};

export const getEventsFiltered = async (operatorID, filters) => {
  const {
    start_ts,
    end_ts,
    status = "All",
    searchterm,
    page = 1,
    numPerPage = 6,
  } = filters;

  const parsedPage = parseInt(page, 10);
  const parsedNumPerPage = parseInt(numPerPage, 10);
  const currentPage = isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
  const currentNumPerPage =
    isNaN(parsedNumPerPage) || parsedNumPerPage < 1 ? 6 : parsedNumPerPage;

  let queryParts = [];
  let values = [];
  let paramIndex = 1;

  queryParts.push(`operator_id = $${paramIndex}`);
  values.push(operatorID);
  paramIndex++;

  if (start_ts) {
    queryParts.push(`start_ts >= $${paramIndex}`);
    values.push(start_ts);
    paramIndex++;
  }
  if (end_ts) {
    queryParts.push(`end_ts <= $${paramIndex}`);
    values.push(end_ts);
    paramIndex++;
  }

  if (status && status !== "All") {
    if (status === "Ongoing") {
      queryParts.push(`start_ts <= NOW() AND end_ts >= NOW()`);
    } else if (status === "Upcoming") {
      queryParts.push(`start_ts > NOW()`);
    } else if (status === "Past") {
      queryParts.push(`end_ts < NOW()`);
    }
  }

  let orderClause = "start_ts DESC";
  if (searchterm) {
    queryParts.push(
      `(LOWER(title) ILIKE $${paramIndex} OR LOWER(description) ILIKE $${
        paramIndex + 1
      })`
    );
    orderClause = `
      CASE WHEN events.title ILIKE $${paramIndex} THEN 1 ELSE 2 END,
      events.end_ts
    `;
    const searchPattern = `%${searchterm.toLowerCase()}%`;
    values.push(searchPattern);
    values.push(searchPattern);
    paramIndex += 2;
  }

  const whereClause =
    queryParts.length > 0 ? `WHERE ${queryParts.join(" AND ")}` : "";

  const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM events
        ${whereClause};
    `;
  const [{ total }] = await sql.unsafe(countQuery, values);
  const offset = (currentPage - 1) * currentNumPerPage;

  const finalQuery = `
        SELECT * FROM events
        ${whereClause}
        ORDER BY ${orderClause}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
    `;

  values.push(currentNumPerPage, offset);

  try {
    const response = await sql.unsafe(finalQuery, values);

    return {
      data: response,
      page: currentPage,
      numPerPage: currentNumPerPage,
      total,
      totalPages: Math.ceil(total / currentNumPerPage),
      hasNext: offset + response.length < total,
    };
  } catch (error) {
    throw new HttpError(500, "Internal Server Error");
  }
};

export const exportParticipant = async (operatorID, event_id) => {
  const event = await getEventByID(event_id);

  if (!event || event.length === 0) {
    throw new HttpError(404, "No such event");
  }

  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
  const thisEvent = event[0];
  const { form_id: formId } = thisEvent;

  let formDoc = null;
  if (formId) {
    const [form] = await sql`SELECT * FROM forms WHERE id = ${formId}`;
    if (!form) throw new HttpError(404, "Form not found for this event");
    const fields = await sql`
      SELECT name, label FROM form_fields WHERE form_id = ${formId} ORDER BY sort_order
    `;
    formDoc = { ...form, fields };
  }

  const registrations = await sql`
    SELECT
      beneficiaries.name,
      beneficiaries.email,
      beneficiaries.telegram,
      registrations.registered_at,
      registrations.present,
      registrations.response_id
    FROM beneficiaries
    JOIN registrations ON beneficiaries.beneficiary_id = registrations.beneficiary_id
    JOIN events ON registrations.event_id = events.event_id
    WHERE events.event_id = ${event_id}
    ORDER BY registrations.registered_at ASC
  `;

  if (!registrations || registrations.length === 0) {
    throw new HttpError(404, "No participants found for this event");
  }

  const responseIds = registrations.map((r) => r.response_id).filter(Boolean);

  let responsesById = {};
  if (responseIds.length > 0) {
    const responseDocs = await sql`
      SELECT * FROM form_submissions WHERE id = ANY(${responseIds})
    `;
    responsesById = responseDocs.reduce((acc, resp) => {
      acc[String(resp.id)] = resp;
      return acc;
    }, {});
  }

  const baseHeaders = [
    "name",
    "email",
    "telegram",
    "registered_at",
    "present",
  ];

  const dynamicColumns = formDoc
    ? formDoc.fields.map((f) => ({
        header: f.label,
        key: f.name,
      }))
    : [];

  const csvFields = [
    ...baseHeaders,
    ...dynamicColumns.map((col) => col.header),
  ];

  const csvData = registrations.map((row) => {
    const {
      name,
      email,
      telegram,
      registered_at,
      present,
      response_id,
    } = row;

    const respDoc = response_id != null ? responsesById[String(response_id)] : null;
    const answers = respDoc?.answers || {};

    const dataRow = {
      name,
      email,
      telegram,
      registered_at,
      present,
    };

    for (const col of dynamicColumns) {
      dataRow[col.header] = answers[col.key] ?? "";
    }

    return dataRow;
  });

  const csv = parse(csvData, { fields: csvFields });

  const filePath = `participants_event_${event_id}.csv`;
  fs.writeFileSync(filePath, csv);

  return filePath;
};
