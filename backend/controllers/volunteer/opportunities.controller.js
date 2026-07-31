import * as opportunitiesModel from "../../models/volunteer/opportunities.model.js";

export const listOpportunities = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await opportunitiesModel.listOpportunities(volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const signUp = async (req, res) => {
  try {
    const volunteer_id = req.session.user.volunteer_id;
    const event_id = parseInt(req.params.eventId, 10);
    if (!event_id) return res.status(400).json({ error: "Invalid event ID" });
    const assignment = await opportunitiesModel.signUp(volunteer_id, event_id);
    if (!assignment) return res.status(409).json({ error: "Already signed up for this event" });
    return res.status(201).json(assignment);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const withdraw = async (req, res) => {
  try {
    const volunteer_id = req.session.user.volunteer_id;
    const event_id = parseInt(req.params.eventId, 10);
    if (!event_id) return res.status(400).json({ error: "Invalid event ID" });
    const deleted = await opportunitiesModel.withdraw(volunteer_id, event_id);
    if (!deleted) return res.status(404).json({ error: "Signup not found" });
    return res.status(200).json({ message: "Withdrawn successfully" });
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
