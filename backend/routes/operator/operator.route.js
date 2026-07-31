import { Router } from "express";
export const router = Router()

import { router as announcementsRoute }        from "./announcements.route.js";
import { router as eventsRoute }               from "./events.route.js";
import { router as attendanceRoute }           from "./attendance.route.js";
import { router as profileRoute }              from "./profile.route.js";
import { router as calendarRoute }             from "./calendar.route.js";
import { router as volunteerAssignmentsRoute } from "./volunteer_assignments.route.js";

router.use("/announcements",         announcementsRoute);
router.use("/events",                eventsRoute);
router.use("/attendance",            attendanceRoute);
router.use("/profile",               profileRoute);
router.use("/calendar",              calendarRoute);
router.use("/volunteer-assignments", volunteerAssignmentsRoute);
