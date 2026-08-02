import { Router } from "express";
import * as eventsController from "../../controllers/public/events.controller.js";

export const router = Router();

router.get("/volunteer-opportunities", eventsController.getVolunteerOpportunities);
router.get("/:id", eventsController.getEventByID);
router.get("/", eventsController.getEvents);
