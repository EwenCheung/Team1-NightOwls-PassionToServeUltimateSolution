import { Router } from "express";
import * as aiTeacherController from "../../controllers/beneficiary/ai-teacher.controller.js";

export const router = Router();

router.get("/courses", aiTeacherController.getCourses);
router.post("/transcript", aiTeacherController.getTranscript);
router.post("/chat", aiTeacherController.postChat);
