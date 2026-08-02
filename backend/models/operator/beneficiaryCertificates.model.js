import { sql } from "../../helpers/db.js";
import { HttpError } from "../../helpers/HttpError.js";
import { assertOwnsEvent } from "../../helpers/assertOwnsEvent.js";

// Participation certificates for beneficiaries who actually attended an event.
//
// Everything printed on the certificate is snapshotted into the row at issue
// time, so renaming or deleting the event afterwards cannot change a document
// somebody has already been handed.

/**
 * Issues a Certificate of Participation to every registration on this event
 * marked `present = TRUE`, optionally narrowed to a subset of beneficiaries.
 *
 * The `present = TRUE` filter is applied SERVER-SIDE and is not negotiable:
 * `registrations.present` defaults to false, so a client bug that posted every
 * registered id would otherwise mint certificates for people who never turned
 * up — the one failure mode that damages the nonprofit's credibility.
 *
 * Idempotent via the uq_bc_event partial index, which is why re-running "End
 * Event" is safe and useful: it tops up anyone marked present since the last
 * run without touching anyone who already has theirs.
 *
 * Takes `db` so it can run inside the End Event transaction.
 */
export const issueEventCertificates = async (
  eventID,
  { beneficiaryIds = null, operatorID = null, db = sql } = {}
) => {
  // Nested fragment rather than a nullable array parameter, matching the
  // pattern in models/beneficiary/announcements.models.js.
  const subset = beneficiaryIds?.length
    ? db`AND r.beneficiary_id = ANY(${beneficiaryIds})`
    : db``;

  return db`
        INSERT INTO beneficiary_certificates
            (beneficiary_id, kind, event_id, title, subtitle, context_json, completed_on, issued_by)
        SELECT
            r.beneficiary_id,
            'event',
            e.event_id,
            'Certificate of Participation',
            e.title,
            jsonb_build_object(
                'event_date', e.end_ts::date,
                'location',   e.location,
                'organiser',  o.name
            ),
            -- Dated the EVENT, not the click. An organiser closing out a day
            -- late must not produce a certificate claiming the wrong date.
            e.end_ts::date,
            ${operatorID}
        FROM registrations r
        JOIN events    e ON e.event_id    = r.event_id
        JOIN operators o ON o.operator_id = e.operator_id
        WHERE r.event_id = ${eventID}
          AND r.present = TRUE
          ${subset}
        ON CONFLICT (beneficiary_id, event_id) WHERE kind = 'event' DO NOTHING
        RETURNING *`;
};

export const listEventCertificates = async (eventID, operatorID) => {
  await assertOwnsEvent(eventID, operatorID);
  return sql`
        SELECT certificate_id, beneficiary_id, completed_on, issued_at
        FROM beneficiary_certificates
        WHERE event_id = ${eventID} AND kind = 'event'
        ORDER BY issued_at DESC`;
};

/**
 * Undo for a single mis-issued certificate. There is deliberately no
 * "un-complete the whole event" — that would mean revoking documents people
 * may already have printed and clawing back volunteer hours that badges were
 * computed from. One at a time is the right granularity for a mistake.
 *
 * Ownership is checked through the event rather than by id, because the caller
 * supplies only a certificate id — without this join it would be an IDOR.
 */
export const revokeEventCertificate = async (certificateID, operatorID) => {
  const [deleted] = await sql`
        DELETE FROM beneficiary_certificates
        WHERE certificate_id = ${certificateID}
          AND kind = 'event'
          AND event_id IN (SELECT event_id FROM events WHERE operator_id = ${operatorID})
        RETURNING *`;

  if (!deleted) throw new HttpError(404, "No such certificate");
  return deleted;
};
