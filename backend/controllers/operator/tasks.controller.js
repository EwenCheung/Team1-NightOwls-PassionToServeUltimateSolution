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
    const { event_id, title, description, role } = req.body;
    const operatorID = req.session?.user?.operator_id;
    if (!event_id || !title?.trim()) {
      return res.status(400).json({ error: "event_id and title are required" });
    }
    const result = await tasksModel.createTask(event_id, operatorID, title.trim(), { description, role });
    return res.status(201).json(result);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const generateTasks = async (req, res) => {
  try {
    const { event_id } = req.body;
    const operatorID = req.session?.user?.operator_id;
    if (!event_id) return res.status(400).json({ error: "event_id is required" });
    const result = await tasksModel.generateTasks(event_id, operatorID);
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
    const { title, description, role, status, needs_help, assigned_volunteer_id, assigned_to_operator } = req.body;
    const result = await tasksModel.updateTask(taskId, operatorID, { title, description, role, status, needs_help, assigned_volunteer_id, assigned_to_operator });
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
