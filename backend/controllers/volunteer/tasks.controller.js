import * as tasksModel from "../../models/volunteer/tasks.model.js";

function parseTaskID(value) {
  const taskID = Number(value);
  return Number.isSafeInteger(taskID) && taskID > 0 ? taskID : null;
}

export const expressInterest = async (req, res) => {
  try {
    const taskId = parseTaskID(req.params.taskId);
    if (!taskId) return res.status(400).json({ error: "Invalid task ID" });

    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await tasksModel.expressInterest(taskId, volunteer_id);
    return res.status(201).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const withdrawInterest = async (req, res) => {
  try {
    const taskId = parseTaskID(req.params.taskId);
    if (!taskId) return res.status(400).json({ error: "Invalid task ID" });

    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await tasksModel.withdrawInterest(taskId, volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const updateTaskStatus = async (req, res) => {
  try {
    const taskId = parseTaskID(req.params.taskId);
    if (!taskId) return res.status(400).json({ error: "Invalid task ID" });

    const { status } = req.body;
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await tasksModel.updateTaskStatus(taskId, volunteer_id, status);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
