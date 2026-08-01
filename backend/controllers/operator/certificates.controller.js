import * as certificatesModel from "../../models/operator/certificates.model.js";

export const issueHours = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { event_id, volunteer_id, hours } = req.body;
    if (!event_id || !volunteer_id || hours === undefined) {
      return res.status(400).json({ error: "event_id, volunteer_id and hours are required" });
    }
    const result = await certificatesModel.issueHours(operatorID, event_id, volunteer_id, hours);
    return res.status(201).json(result);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const completeEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { eventId } = req.params;
    const { volunteers } = req.body;
    if (!volunteers?.length) {
      return res.status(400).json({ error: 'volunteers array is required' });
    }
    await certificatesModel.completeEvent(operatorID, eventId, volunteers);
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const listForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const operatorID = req.session?.user?.operator_id;
    const results = await certificatesModel.listForEvent(eventId, operatorID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
