import { Router } from "express";
import * as tasksController from "../../controllers/volunteer/tasks.controller.js";

export const router = Router();

router.post("/:taskId/interest", tasksController.expressInterest);
router.delete("/:taskId/interest", tasksController.withdrawInterest);
router.patch("/:taskId/status", tasksController.updateTaskStatus);
