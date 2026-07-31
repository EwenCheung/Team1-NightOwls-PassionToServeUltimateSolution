import * as vaModel from "../../models/operator/volunteer_assignments.model.js";

export const listForEvent = async (req, res) => {
  try {
    const event_id = parseInt(req.params.eventId, 10);
    const operatorID = req.session?.user?.operator_id;
    if (!event_id) return res.status(400).json({ error: "Invalid event ID" });
    const data = await vaModel.listForEvent(event_id, operatorID);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const updateAssignment = async (req, res) => {
  try {
    const assignment_id = parseInt(req.params.assignmentId, 10);
    const operatorID = req.session?.user?.operator_id;
    if (!assignment_id) return res.status(400).json({ error: "Invalid assignment ID" });
    const { role, status } = req.body ?? {};
    const updated = await vaModel.updateAssignment(assignment_id, operatorID, { role, status });
    if (!updated) return res.status(404).json({ error: "Assignment not found" });
    return res.status(200).json(updated);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const deleteAssignment = async (req, res) => {
  try {
    const assignment_id = parseInt(req.params.assignmentId, 10);
    const operatorID = req.session?.user?.operator_id;
    if (!assignment_id) return res.status(400).json({ error: "Invalid assignment ID" });
    const deleted = await vaModel.deleteAssignment(assignment_id, operatorID);
    if (!deleted) return res.status(404).json({ error: "Assignment not found" });
    return res.status(200).json({ message: "Assignment removed" });
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
