import { sql } from "./db.js";
import { HttpError } from "./HttpError.js";

// The "is this your event?" guard, extracted because the same twelve lines were
// copied into models/operator/certificates.model.js and
// models/operator/volunteer_assignments.model.js, and written inline five more
// times in models/operator/attendance.model.js.
//
// 404 before 403 on purpose: telling a stranger "that event exists but isn't
// yours" leaks which event ids are real.

export async function assertOwnsEvent(eventID, operatorID) {
  const [event] = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}`;

  if (!event) throw new HttpError(404, "No such event");
  if (event.operator_id !== operatorID) throw new HttpError(403, "Not your event");
}

// Same guard, but hands back the whole row. Callers that need the event's
// title, times or location for a snapshot would otherwise query twice for
// something the guard already fetched.
export async function assertOwnsEventReturning(eventID, operatorID) {
  const [event] = await sql`
        SELECT * FROM events
        WHERE event_id = ${eventID}`;

  if (!event) throw new HttpError(404, "No such event");
  if (event.operator_id !== operatorID) throw new HttpError(403, "Not your event");
  return event;
}
