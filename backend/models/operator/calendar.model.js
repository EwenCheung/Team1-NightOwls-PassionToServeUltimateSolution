import { sql } from '../../helpers/db.js';
import { HttpError } from "../../helpers/HttpError.js";

export const getEventCalendarByOperator = async (operatorID, year, month) => {
    if(month < 1 || month > 12){
        throw new HttpError(400, "month can only be between 1-12");
    }

    const currentYear = new Date().getFullYear()
    if(year < currentYear || year > currentYear + 1){
        throw new HttpError(400, "year limited to current or next year")
    }
    const response = await sql`
        WITH official_events AS (
            SELECT
                'official_event'::text AS source,
                e.event_id AS source_id,
                e.event_id,
                e.title,
                e.location,
                COALESCE(e.subheader, e.description) AS description,
                e.start_ts,
                e.end_ts
            FROM events e
            WHERE e.start_ts <= make_date(${year}, ${month}, 1) + interval '1 month' - interval '1 day'
            AND e.end_ts >= make_date(${year}, ${month}, 1)
            AND e.operator_id = ${operatorID}
        ),
        unofficial_events AS (
            SELECT
                'unofficial_event'::text AS source,
                c.calendar_event_id AS source_id,
                NULL::int AS event_id,
                c.title,
                c.location,
                c.description,
                c.start_ts,
                c.end_ts
            FROM operator_calendar c
            WHERE c.operator_id = ${operatorID}
            AND c.start_ts <= make_date(${year}, ${month}, 1) + interval '1 month' - interval '1 day'
            AND c.end_ts >= make_date(${year}, ${month}, 1)
        )

        SELECT * FROM official_events
        UNION ALL
        SELECT * FROM unofficial_events
        ORDER BY start_ts;
    `
    return response
};

export const addCalendarEvent = async(operatorID, title, description, start_ts, end_ts, location) => {

    const response = await sql`
        INSERT INTO operator_calendar (operator_id, title, description, start_ts, end_ts, location)
        VALUES (${operatorID}, ${title}, ${description}, ${start_ts}, ${end_ts}, ${location})
        RETURNING *`
    return response;
}

export const deleteCalendarEvent = async(calendar_event_id, operatorID) => {
    const calendarEvent = await sql`
        SELECT operator_id FROM operator_calendar
        WHERE calendar_event_id = ${calendar_event_id}
    `

    if(!calendarEvent[0]){
        throw new HttpError(404, "No such calendar event")
    }

    const { operator_id } = calendarEvent[0]

    if(operator_id !== operatorID){
        throw new HttpError(403, "Not your calendar event")
    }

    const response = await sql`
        DELETE FROM operator_calendar
        WHERE calendar_event_id = ${calendar_event_id}
        RETURNING *`
    return response;
}

export const editCalendarEvent = async(calendar_event_id, operatorID, fields) => {
    const calendarEvent = await sql`
        SELECT operator_id FROM operator_calendar
        WHERE calendar_event_id = ${calendar_event_id}
    `

    if(!calendarEvent[0]){
        throw new HttpError(404, "No such calendar event")
    }

    const { operator_id } = calendarEvent[0]

    if(operator_id !== operatorID){
        throw new HttpError(403, "Not your calendar event")
    }

    // SECURITY: `fields` is `{ calendar_event_id, ...req.body }` from the
    // controller, so its KEYS are attacker-controlled. Interpolating them
    // straight into the SET clause parameterises the values but NOT the
    // column names, letting a crafted key inject raw SQL. Allowlist the
    // editable columns; anything else is ignored.
    // (Same fix applied to editAnnouncement in
    // models/operator/announcements.models.js.)
    const EDITABLE_COLUMNS = ["title", "location", "description", "start_ts", "end_ts"]

    const setClauses = []
    const values = []

    Object.entries(fields).forEach(([key, value]) => {
        if (!EDITABLE_COLUMNS.includes(key)) return
        setClauses.push(`${key} = $${values.length + 1}`)
        values.push(value)
    })

    if (setClauses.length === 0) {
        throw new HttpError(400, "No editable fields supplied")
    }

    setClauses.push(`updated_at = NOW()`)
    values.push(calendar_event_id)

    const query = `
        UPDATE operator_calendar
        SET ${setClauses.join(", ")}
        WHERE calendar_event_id = $${values.length}
        RETURNING *;
    `

    const response = await sql.unsafe(query, values)

    return response;
}
