import * as eventsModel from "../../models/operator/events.model.js";
import { HttpError } from "../../helpers/HttpError.js";
import { buildIcsFromEvents } from "../../helpers/exportIcs.js";
import fs from "fs";

export const getEventByOperatorID = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const numPerPage = req.query.numPerPage
      ? parseInt(req.query.numPerPage)
      : 6;
    const events = await eventsModel.getEventByOperatorID(operatorID, page, numPerPage);

    return res.status(200).json(events);
  } catch (e) {
    return res
      .status(500)
      .json({ error: "Failed to retrieve events.", details: e.message });
  }
};

export const createEvent = async (req, res) => {
  try {
    const event = { ...req.body, operator_id: req.session.user.operator_id };
    const result = await eventsModel.insertEvent(event, req.file);
    return res.status(201).json({ event_id: result[0]?.event_id });
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Failed to insert event", detail: err.message });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { ...fields } = req.body;
    const event_id = req.params.id;
    const poster = req.file;
    await eventsModel.updateEvent(operatorID, event_id, fields, poster);
    return res.status(200).json({ message: "Event updated successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const publishEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const result = await eventsModel.publishEvent(operatorID, req.params.id);
    return res.status(200).json(result[0]);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const unpublishEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const result = await eventsModel.unpublishEvent(operatorID, req.params.id);
    return res.status(200).json(result[0]);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    await eventsModel.deleteEvent(req.params.id, operatorID);
    return res.status(200).json({ message: "Event deleted successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getLatestEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const results = await eventsModel.getLatestEvent(operatorID);
    return res.status(200).json(results);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getRecentEvents = async (req, res) => {
  try {
    const { numEvents } = req.query;
    const operatorID = req.session?.user?.operator_id;
    const results = await eventsModel.getRecentEvents(operatorID, numEvents);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getOperatorEventsFiltered = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;

    const filters = {
      start_ts: req.query.start_ts,
      end_ts: req.query.end_ts,
      status: req.query.status,
      searchterm: req.query.searchterm,
      page: req.query.page ? parseInt(req.query.page) : undefined,
      numPerPage: req.query.numPerPage
        ? parseInt(req.query.numPerPage)
        : undefined,
    };
    const events = await eventsModel.getEventsFiltered(operatorID, filters);

    return res.status(200).json(events);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const exportCalendar = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;

    const events = await eventsModel.getEventByOperatorID(operatorID);

    const ics = buildIcsFromEvents(events.data, {
      calendarName: "Events",
    });
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="events_export.ics"'
    );
    return res.status(200).send(ics);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getOperatorEventByEventID = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { event_id } = req.query;
    const events = await eventsModel.getOperatorEventByEventID(operatorID, event_id);

    return res.status(200).json(events);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const exportParticipant = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { event_id } = req.query;
    const filePath = await eventsModel.exportParticipant(operatorID, event_id);
    res.download(filePath, (err) => {
      if (err) {
        return res.status(500).json({ error: "Failed to download file" });
      }

      fs.unlinkSync(filePath);
    });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
