import * as tasksModel from "../../models/operator/tasks.model.js";

export const listForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const operatorID = req.session?.user?.operator_id;
    const results = await tasksModel.listForEvent(eventId, operatorID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const createTask = async (req, res) => {
  try {
    const { event_id, title } = req.body;
    const operatorID = req.session?.user?.operator_id;
    if (!event_id || !title?.trim()) {
      return res.status(400).json({ error: "event_id and title are required" });
    }
    const result = await tasksModel.createTask(event_id, operatorID, title.trim());
    return res.status(201).json(result);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const updateTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const operatorID = req.session?.user?.operator_id;
    const { title, status, needs_help } = req.body;
    const result = await tasksModel.updateTask(taskId, operatorID, { title, status, needs_help });
    return res.status(200).json(result);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const reorderTasks = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { updates } = req.body;
    const results = await tasksModel.reorderTasks(operatorID, updates);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    const operatorID = req.session?.user?.operator_id;
    const result = await tasksModel.deleteTask(taskId, operatorID);
    if (!result) return res.status(404).json({ error: "No such task" });
    return res.status(200).json({ message: "Task deleted successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
