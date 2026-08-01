import { Router } from "express";
import * as tasksController from "../../controllers/volunteer/tasks.controller.js";

export const router = Router();

router.patch("/:taskId/claim", tasksController.claimTask);
router.patch("/:taskId/status", tasksController.updateTaskStatus);
