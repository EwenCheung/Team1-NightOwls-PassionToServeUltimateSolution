import { Router } from "express";
import * as tasksController from "../../controllers/operator/tasks.controller.js";

export const router = Router();

router.get("/event/:eventId", tasksController.listForEvent);
router.post("/generate", tasksController.generateTasks);
router.post("/", tasksController.createTask);
router.patch("/reorder", tasksController.reorderTasks);
router.patch("/:taskId", tasksController.updateTask);
router.delete("/:taskId", tasksController.deleteTask);
