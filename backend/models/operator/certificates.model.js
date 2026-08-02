import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";
import { assertOwnsEvent } from "../../helpers/assertOwnsEvent.js";

export const issueHours = async (operatorID, eventID, volunteerID, hours) => {
  await assertOwnsEvent(eventID, operatorID);

  if (!hours || hours <= 0) {
    throw new HttpError(400, "Hours must be greater than 0");
  }

  const response = await sql`
        INSERT INTO certificates (volunteer_id, event_id, hours, issued_at)
        VALUES (${volunteerID}, ${eventID}, ${hours}, NOW())
        RETURNING *`;
  return response[0];
};

export const listForEvent = async (eventID, operatorID) => {
  await assertOwnsEvent(eventID, operatorID);

  const response = await sql`
        SELECT * FROM certificates
        WHERE event_id = ${eventID}
        ORDER BY issued_at DESC`;
  return response;
};

// The Volunteers tab's "Complete Event" button still calls this, but it now
// delegates to the single event-completion implementation so the two can't
// diverge — and so pressing it also releases participant certificates and
// stamps the event, exactly as the event-level "End Event" button does.
//
// The old inline version is gone deliberately: it inserted hours with no
// guard (so a double-click doubled everyone's hours) and flipped cancelled
// assignments to completed. Both are fixed by the shared implementation.
export const completeEvent = async (operatorID, eventID, volunteers) => {
  const { completeEvent: completeEventImpl } = await import("./events.model.js");
  return completeEventImpl(operatorID, eventID, { volunteers });
};
