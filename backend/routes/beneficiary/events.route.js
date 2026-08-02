import { Router } from "express";
import * as eventsController from "../../controllers/beneficiary/events.controller.js"

export const router = Router()

router.get("/", eventsController.getEvents)
router.get("/byID/:id", eventsController.getEventByID)
router.get("/filtered", eventsController.getEventsFiltered)
router.post("/registration", eventsController.signUpEvent)
router.post("/favourite", eventsController.favouriteEvent)
router.delete("/unregistration", eventsController.unSignUpEvent)
router.delete("/unfavourite", eventsController.unfavouriteEvent)
router.get("/calendar", eventsController.getEventCalendarByMonth)
// Literal path, declared before any /:id route so it isn't swallowed.
router.get("/recent-attended", eventsController.getRecentAttendedEvents)
router.get("/export", eventsController.exportCalendar)
