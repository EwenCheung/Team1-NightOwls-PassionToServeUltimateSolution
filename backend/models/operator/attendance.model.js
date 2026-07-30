import { neon } from "@neondatabase/serverless";
const sql = neon(`${process.env.DATABASE_URL}`);
import { HttpError } from "../../helpers/HttpError.js";

export const getRegistrationsByEvent = async (eventID, operatorID) => {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  const { operator_id } = event[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  const response = await sql`
        SELECT
            r.beneficiary_id,
            r.event_id,
            r.registered_at,
            r.present,
            r.attendance_updated,
            s.name,
            s.email,
            s.telegram
        FROM registrations r
        JOIN beneficiaries s ON s.beneficiary_id = r.beneficiary_id
        WHERE event_id = ${eventID}
        `;
  return response;
};

export const markPresent = async (beneficiaryID, eventID, operatorID) => {
  const event = await sql`
          SELECT operator_id FROM events
          WHERE event_id = ${eventID}
      `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  const { operator_id } = event[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  const attendanceDate = new Date(Date.now());

  const response = await sql`
  UPDATE registrations
  SET present = TRUE,
      attendance_updated = ${attendanceDate}
  WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID}
  RETURNING *`;

  return response;
};

export const markAbsent = async (beneficiaryID, eventID, operatorID) => {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  const { operator_id } = event[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }
  const attendanceDate = new Date(Date.now());

  const response = await sql`
  UPDATE registrations
  SET present = FALSE,
      attendance_updated = ${attendanceDate}
  WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID}
  RETURNING *`;
  return response;
};

export const unregisterBeneficiary = async (beneficiaryID, eventID, operatorID) => {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  const { operator_id } = event[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  try {
    const existingRegistration = await sql`
      SELECT * FROM registrations
      WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID}`;

    if (existingRegistration.length === 0) {
      throw new HttpError(404, "Registration not found");
    }

    const deletedRegistration = await sql`
      DELETE from registrations
      WHERE beneficiary_id = ${beneficiaryID} AND event_id = ${eventID}
      RETURNING *`;

    const updateEvent = await sql`
      UPDATE events
      SET num_signups = GREATEST(num_signups - 1, 0)
      WHERE event_id = ${eventID}
      RETURNING *`;

    return {
      deletedRegistration: deletedRegistration[0],
      updateEvent: updateEvent[0],
    };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw new HttpError(500, "Failed to unregister beneficiary");
  }
};

export const getRegistrationsByEventByBeneficiary = async (eventID, operatorID, beneficiaryID) => {
  const event = await sql`
        SELECT operator_id FROM events
        WHERE event_id = ${eventID}
    `;

  if (!event[0]) {
    throw new HttpError(404, "No such event");
  }

  const { operator_id } = event[0];

  if (operator_id !== operatorID) {
    throw new HttpError(403, "Not your event");
  }

  const response = await sql`
        SELECT
            r.beneficiary_id,
            r.event_id,
            r.registered_at,
            r.present,
            r.attendance_updated,
            r.response_id,
            s.name,
            s.email,
            s.telegram
        FROM registrations r
        JOIN beneficiaries s ON s.beneficiary_id = r.beneficiary_id
        WHERE event_id = ${eventID}
        AND s.beneficiary_id = ${beneficiaryID}
        `;
  return response;
};
