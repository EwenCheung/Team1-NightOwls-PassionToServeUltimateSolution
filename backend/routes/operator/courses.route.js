import { Router } from "express";
import * as coursesController from "../../controllers/operator/courses.controller.js";

export const router = Router();

// Operators edit how a subject is TAUGHT, not the course catalogue itself.
// The unit of editing is the track, so a course added later inherits its
// coaching for free; the per-course route is an override for the rare lesson
// that needs something different.
router.get("/tracks", coursesController.listTracksForTeaching);
router.put("/tracks/:track/teaching", coursesController.updateTrackTeaching);
router.put("/:courseId/teaching", coursesController.updateCourseOverride);
