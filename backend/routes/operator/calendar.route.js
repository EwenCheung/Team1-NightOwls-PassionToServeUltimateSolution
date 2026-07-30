import { Router } from "express";
import * as calendarController from "../../controllers/operator/calendar.controller.js"

export const router = Router()

router.get("/", calendarController.getEventCalendarByOperator)
router.post("/add", calendarController.addCalendarEvent)
router.delete("/delete", calendarController.deleteCalendarEvent)
router.patch("/edit", calendarController.editCalendarEvent)
