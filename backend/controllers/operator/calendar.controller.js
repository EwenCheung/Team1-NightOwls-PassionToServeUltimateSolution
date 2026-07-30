import * as calendarModel from "../../models/operator/calendar.model.js"

export const getEventCalendarByOperator = async (req, res) => {
    try {
        const { year, month } = req.query;
        const operatorID = req.session?.user?.operator_id;
        const results = await calendarModel.getEventCalendarByOperator(operatorID, year, month);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
        return res.status(e.status).json({ error: e.message });
        } else {
        return res.status(500).json({ error: e.message });
        }
    }
};

export const addCalendarEvent = async (req, res) => {
  try {
    const { title, description, start_ts, end_ts, location } = req.body;
    const operatorID = req.session?.user?.operator_id;
    const results = await calendarModel.addCalendarEvent(
        operatorID,
        title,
        description,
        start_ts,
        end_ts,
        location
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const deleteCalendarEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { calendar_event_id } = req.query;
    const results = await calendarModel.deleteCalendarEvent(
      calendar_event_id,
      operatorID
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const editCalendarEvent = async (req, res) => {
  try {
    const { calendar_event_id, ...fields } = req.body;
    const operatorID = req.session?.user?.operator_id;
    if (!calendar_event_id) {
      return res.status(400).json({ error: "calendar event id is required" });
    }
    if (Object.keys(fields).length === 0) {
      return res.status(400).json({ error: "no updates" });
    }
    const results = await calendarModel.editCalendarEvent(
      calendar_event_id,
      operatorID,
      fields
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
