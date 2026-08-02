import { Router } from "express";
import * as eventsController from "../../controllers/operator/events.controller.js";
import { upload } from "../../helpers/upload.js";

export const router = Router();

router.post("/create", upload.single("file"), eventsController.createEvent);
router.post("/rewrite-description", eventsController.rewriteDescription);
router.post("/autofill-details", eventsController.autofillDetails);
router.post("/suggest-form-questions", eventsController.suggestFormQuestions);
router.patch("/:id", upload.single("file"), eventsController.updateEvent);
router.patch("/:id/publish", eventsController.publishEvent);
router.patch("/:id/unpublish", eventsController.unpublishEvent);
// End Event: releases volunteer hours + participant certificates and stamps
// events.completed_at. Idempotent — re-running tops up stragglers.
router.get("/:id/completion-preview", eventsController.getCompletionPreview);
router.post("/:id/complete", eventsController.completeEvent);
router.delete("/:id", eventsController.deleteEvent);
router.get("/byOperator", eventsController.getEventByOperatorID);
router.get("/latest", eventsController.getLatestEvent);
router.get("/recent", eventsController.getRecentEvents);
router.get("/export", eventsController.exportCalendar);
router.get("/byOperator/filtered", eventsController.getOperatorEventsFiltered)
router.get("/eventID", eventsController.getOperatorEventByEventID);
router.get("/exportdata", eventsController.exportParticipant)
