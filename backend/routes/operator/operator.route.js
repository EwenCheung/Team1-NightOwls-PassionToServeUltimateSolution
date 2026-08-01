import { Router } from "express";
export const router = Router()

import { router as announcementsRoute }        from "./announcements.route.js";
import { router as eventsRoute }               from "./events.route.js";
import { router as attendanceRoute }           from "./attendance.route.js";
import { router as profileRoute }              from "./profile.route.js";
import { router as calendarRoute }             from "./calendar.route.js";
import { router as volunteerAssignmentsRoute } from "./volunteer_assignments.route.js";
import { router as tasksRoute }                from "./tasks.route.js";
import { router as certificatesRoute }         from "./certificates.route.js";
import { router as aiSettingsRoute }           from "./ai_settings.route.js";
import { router as coursesRoute }              from "./courses.route.js";

router.use("/announcements",         announcementsRoute);
router.use("/events",                eventsRoute);
router.use("/attendance",            attendanceRoute);
router.use("/profile",               profileRoute);
router.use("/calendar",              calendarRoute);
router.use("/volunteer-assignments", volunteerAssignmentsRoute);
router.use("/tasks",                 tasksRoute);
router.use("/certificates",          certificatesRoute);
router.use("/ai-settings",           aiSettingsRoute);
router.use("/courses",               coursesRoute);
