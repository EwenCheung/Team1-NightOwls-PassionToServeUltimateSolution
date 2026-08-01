import { Router } from "express";
import * as coursesController from "../../controllers/operator/courses.controller.js";

export const router = Router();

// Operators only edit how a course is TAUGHT — the AI teacher's persona and
// subject notes. Creating, ordering and unlocking courses stay with the
// beneficiary-side course model that already owns them.
router.get("/", coursesController.listCoursesForTeaching);
router.put("/:courseId/teaching", coursesController.updateCourseTeachingProfile);
