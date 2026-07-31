import { Router } from "express";
import * as coursesController from "../../controllers/beneficiary/courses.controller.js";

export const router = Router();

router.get("/", coursesController.getCourses);
// NOTE: /notes must be registered before /:id, otherwise Express would
// match "notes" as the :id param.
router.get("/notes", coursesController.getAllNotes);
router.get("/:id", coursesController.getCourseById);
router.post("/:id/complete", coursesController.completeCourse);
router.get("/:id/transcript", coursesController.getTranscript);
router.get("/:id/notes", coursesController.getNotes);
router.post("/:id/notes/generate", coursesController.generateNotes);
router.get("/:id/quiz", coursesController.getQuiz);
router.post("/:id/quiz/generate", coursesController.generateQuiz);
