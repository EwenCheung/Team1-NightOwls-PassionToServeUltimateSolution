import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";
import { uploadAndGetUrl } from "../../helpers/uploadFile.js";
import { assertOwnsEventReturning } from "../../helpers/assertOwnsEvent.js";
import { issueEventCertificates } from "./beneficiaryCertificates.model.js";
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
    volunteer_hours,
  } = event;
  const url = await uploadAndGetUrl(file);
  const response = await sql`
        INSERT INTO events (operator_id, title, subheader, description, location, category, start_ts, end_ts, poster, max_signups, signup_link, max_volunteers, skills_needed, languages_needed, interest_tags, volunteer_hours)
        VALUES (${operator_id}, ${title}, ${subheader}, ${description}, ${location}, ${category || null}, ${start_ts}, ${end_ts}, ${url}, ${max_signups}, ${signup_link}, ${max_volunteers || 0}, ${parseJsonArray(skills_needed)}, ${parseJsonArray(languages_needed)}, ${parseJsonArray(interest_tags)}, ${volunteer_hours || 0})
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
    "volunteer_hours",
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
  const eventTitle = event.title ?? "";
  const title = `New: ${eventTitle}`;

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
  const description = parts.join(" ");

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

// ── Event completion ──────────────────────────────────────────────────────
//
// The one action that closes an event out: volunteer hours and participant
// certificates go out together, and the event is stamped as completed. Before
// this, the only completion action was a button inside the Volunteers tab that
// issued hours and never touched the event row, so beneficiaries got nothing
// and an organiser had no single "this is done" moment.

// Volunteers whose hours haven't been set fall back to the event's own
// duration. This is load-bearing, not a nicety: hourInputs in VolunteerTable
// seeds only from ALREADY-ISSUED certificates, so it is 0 for everyone unpaid,
// and the insert below skips hours <= 0. Without a default, a one-click
// "End Event" with untouched inputs would silently issue nobody anything.
const durationHours = (event) => {
  const ms = new Date(event.end_ts) - new Date(event.start_ts);
  if (!Number.isFinite(ms) || ms <= 0) return 1;
  return Math.max(0.5, Math.round((ms / 3600000) * 2) / 2); // nearest half hour
};

// Not every event should hand out a Certificate of Participation. Receiving
// donated goods is not an achievement, and a certificate for it could read as
// demeaning; the NGO's own event documentation says wellness sessions get an
// acknowledgement and no certificate at all. Skill enhancement is the case
// where a certificate is genuinely proof of something.
//
// This is only the DEFAULT — the operator ticks or unticks it when ending the
// event, which is the moment they have the context to decide. Category is a
// useful hint rather than a rule: roughly half the events in the database have
// no category set, so gating on it alone would silently skip most of them.
//
// Unknown defaults to OFF deliberately: a missing certificate is one more
// click, an inappropriate one cannot be unsent.
export const certificatesDefaultFor = (category) => category === "skill_enhancement";

// Shared by the preview and the real thing, so the confirmation can never
// promise something different from what the button does.
const gatherCompletionTargets = async (event, db = sql) => {
  const eventID = event.event_id;

  const volunteers = await db`
        SELECT va.volunteer_id, v.name,
               (c.certificate_id IS NOT NULL) AS already_has_hours
        FROM volunteer_assignments va
        JOIN volunteers v ON v.volunteer_id = va.volunteer_id
        LEFT JOIN certificates c
               ON c.volunteer_id = va.volunteer_id AND c.event_id = va.event_id
        WHERE va.event_id = ${eventID} AND va.status <> 'cancelled'`;

  const participants = await db`
        SELECT r.beneficiary_id, b.name, r.present,
               (bc.certificate_id IS NOT NULL) AS already_has_certificate
        FROM registrations r
        JOIN beneficiaries b ON b.beneficiary_id = r.beneficiary_id
        LEFT JOIN beneficiary_certificates bc
               ON bc.beneficiary_id = r.beneficiary_id
              AND bc.event_id = r.event_id
              AND bc.kind = 'event'
        WHERE r.event_id = ${eventID}`;

  return { volunteers, participants };
};

// What the End Event confirmation shows. A separate endpoint rather than
// counting client-side, because the most important line — how many registered
// people will get NOTHING because they were never marked present — is the
// operator's last chance to notice they forgot to take attendance, and it must
// not be computed from possibly-stale browser state.
export const getCompletionPreview = async (operatorID, eventID) => {
  const event = await assertOwnsEventReturning(eventID, operatorID);
  const { volunteers, participants } = await gatherCompletionTargets(event);

  const hoursEach = durationHours(event);
  const volunteersToIssue = volunteers.filter((v) => !v.already_has_hours);
  const present = participants.filter((p) => p.present);

  return {
    event_id: event.event_id,
    title: event.title,
    start_ts: event.start_ts,
    end_ts: event.end_ts,
    completed_at: event.completed_at,
    has_ended: new Date(event.end_ts) <= new Date(),
    volunteers: {
      to_issue: volunteersToIssue.length,
      hours_each: hoursEach,
      hours_total: Math.round(volunteersToIssue.length * hoursEach * 2) / 2,
      already_have: volunteers.length - volunteersToIssue.length,
    },
    participants: {
      to_issue: present.filter((p) => !p.already_has_certificate).length,
      already_have: present.filter((p) => p.already_has_certificate).length,
      // The line that matters most in the confirmation.
      not_present: participants.length - present.length,
      registered_total: participants.length,
      // What the certificate checkbox should start as, and why — the modal
      // explains the reason rather than silently pre-ticking.
      category: event.category ?? null,
      certificates_default: certificatesDefaultFor(event.category),
    },
  };
};

/**
 * Ends an event: issues volunteer hours, issues participant certificates,
 * marks assignments completed and stamps events.completed_at — all in one
 * transaction, so a partial failure leaves nothing behind and the operator can
 * simply press it again.
 *
 * Safe to run more than once. That is a feature, not a tolerance: the real
 * case is "I marked two more people present afterwards", and re-running tops
 * them up without touching anyone already issued.
 *
 * @param volunteers optional [{ volunteer_id, hours }] from the Volunteers tab;
 *                   anyone omitted falls back to the event duration.
 * @param issueCertificates whether participants get a Certificate of
 *                   Participation. Omitted falls back to the category default,
 *                   so the rule holds for any caller rather than living only in
 *                   the confirmation dialog.
 */
export const completeEvent = async (
  operatorID,
  eventID,
  { volunteers: overrides = null, issueCertificates = undefined } = {}
) => {
  const event = await assertOwnsEventReturning(eventID, operatorID);

  // Gate on start, not end: a multi-day workshop's organiser reasonably closes
  // out before the formal end time, and gating on end_ts would make seeded
  // demo events impossible to complete. The confirmation carries the warning.
  if (new Date(event.start_ts) > new Date()) {
    throw new HttpError(400, "This event hasn't started yet");
  }

  const result = await sql.begin(async (tx) => {
    const { volunteers } = await gatherCompletionTargets(event, tx);
    const fallbackHours = durationHours(event);
    const overrideBy = new Map((overrides ?? []).map((v) => [Number(v.volunteer_id), Number(v.hours)]));

    let volunteersIssued = 0;
    let hoursTotal = 0;
    for (const v of volunteers) {
      const hours = overrideBy.has(v.volunteer_id) ? overrideBy.get(v.volunteer_id) : fallbackHours;
      if (!hours || hours <= 0) continue;

      // WHERE NOT EXISTS rather than ON CONFLICT: `certificates` has no unique
      // constraint, and adding one now would fail against duplicates already in
      // the live database — while deduping them would change volunteers' hour
      // totals and could revoke badges computed from those sums. This guard
      // fixes the long-standing double-issue bug with no migration at all.
      const inserted = await tx`
            INSERT INTO certificates (volunteer_id, event_id, hours, issued_at)
            SELECT ${v.volunteer_id}, ${eventID}, ${hours}, NOW()
            WHERE NOT EXISTS (
                SELECT 1 FROM certificates
                WHERE volunteer_id = ${v.volunteer_id} AND event_id = ${eventID})
            RETURNING certificate_id`;

      if (inserted.length) {
        volunteersIssued += 1;
        hoursTotal += hours;
      }
    }

    // Cancelled assignments stay cancelled — the previous implementation
    // flipped those to completed too.
    await tx`
          UPDATE volunteer_assignments
          SET status = 'completed', updated_at = NOW()
          WHERE event_id = ${eventID} AND status <> 'cancelled'`;

    // Volunteer hours always release — the NGO recognises volunteers for every
    // event type. Participant certificates are the conditional half.
    const wantCertificates =
      issueCertificates === undefined ? certificatesDefaultFor(event.category) : !!issueCertificates;

    const certificates = wantCertificates
      ? await issueEventCertificates(eventID, { operatorID, db: tx })
      : [];

    // COALESCE so re-running keeps the ORIGINAL completion timestamp — the
    // event was ended once; topping up stragglers isn't a second ending.
    const [updatedEvent] = await tx`
          UPDATE events
          SET completed_at = COALESCE(completed_at, NOW()),
              completed_by = COALESCE(completed_by, ${operatorID}),
              updated_at   = NOW()
          WHERE event_id = ${eventID}
          RETURNING completed_at`;

    return {
      volunteers_issued: volunteersIssued,
      hours_total: Math.round(hoursTotal * 2) / 2,
      certificates_issued: certificates.length,
      completed_at: updatedEvent?.completed_at ?? null,
    };
  });

  // Outside the transaction, and only when something actually went out, so a
  // second press is a silent no-op rather than a second broadcast.
  if (result.certificates_issued > 0) {
    try {
      await createCertificateAnnouncement(operatorID, event);
    } catch (e) {
      console.error("[events] certificate announcement failed", { eventID, message: e.message });
    }
  }

  return result;
};

// Beneficiaries have no other reason to open the Achievements page, so this is
// how they find out. Audience is event_attendees, NOT event_participants — the
// latter matches registration, so it would tell people who never showed up
// that their certificate is ready.
const createCertificateAnnouncement = async (operatorID, event) => {
  await sql`
        INSERT INTO announcements (operator_id, event_id, title, description, type, audience)
        VALUES (
            ${operatorID},
            ${event.event_id},
            ${"Your certificate for " + event.title},
            ${"Thank you for joining " + event.title + ". Your Certificate of Participation is ready — open Achievements to view and print it."},
            'update',
            'event_attendees')`;
};
