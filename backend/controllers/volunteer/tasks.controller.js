import * as tasksModel from "../../models/volunteer/tasks.model.js";

export const claimTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await tasksModel.claimTask(taskId, volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const updateTaskStatus = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { status } = req.body;
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await tasksModel.updateTaskStatus(taskId, volunteer_id, status);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
