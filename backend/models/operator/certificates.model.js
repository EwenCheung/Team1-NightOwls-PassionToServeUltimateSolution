import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

async function assertOwnsEvent(eventID, operatorID) {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  if (event[0].operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
}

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

export const completeEvent = async (operatorID, eventID, volunteers) => {
  await assertOwnsEvent(eventID, operatorID);

  for (const { volunteer_id, hours } of volunteers) {
    if (!hours || hours <= 0) continue;
    await sql`
      INSERT INTO certificates (volunteer_id, event_id, hours, issued_at)
      VALUES (${volunteer_id}, ${eventID}, ${hours}, NOW())
    `;
  }

  await sql`
    UPDATE volunteer_assignments
    SET status = 'completed', updated_at = NOW()
    WHERE event_id = ${eventID}
  `;
};
