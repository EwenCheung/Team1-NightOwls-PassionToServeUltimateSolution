import { Router } from "express";
import * as formController from "../controllers/forms.controller.js";

export const router = Router();

// Forms
router.post("/", formController.postCreateForm);
router.get("/", formController.getForms);
router.get("/:id", formController.getForm);

// Submissions
router.post("/:id/submissions", formController.postSubmission);
router.get("/:id/submissions", formController.getFormSubmissions);
router.get("/submissions/:submissionId", formController.getSubmissionById);
