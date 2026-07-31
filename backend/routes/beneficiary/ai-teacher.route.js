import { Router } from "express";
import * as aiTeacherController from "../../controllers/beneficiary/ai-teacher.controller.js";

export const router = Router();

router.post("/chat", aiTeacherController.postChat);
