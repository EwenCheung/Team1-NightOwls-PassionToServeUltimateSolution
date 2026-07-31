import { Router } from "express";
import * as vaController from "../../controllers/operator/volunteer_assignments.controller.js";

export const router = Router();

router.get("/:eventId",              vaController.listForEvent);
router.patch("/:assignmentId",       vaController.updateAssignment);
router.delete("/:assignmentId",      vaController.deleteAssignment);
