import { Router } from "express";
export const router = Router()

import { router as announcementsRoute } from "./announcements.route.js";
import { router as eventsRoute } from "./events.route.js";
import { router as profPgRoute } from "./profPg.route.js";
import { router as followsRoute } from "./follows.route.js";
import { router as coursesRoute } from "./courses.route.js";
import { router as aiTeacherRoute } from "./ai-teacher.route.js";
import { router as awardsRoute } from "./awards.route.js";
import { router as eventPhotosRoute } from "../shared/eventPhotos.route.js";

router.use("/announcements", announcementsRoute)
router.use("/events", eventsRoute)
router.use("/profPg", profPgRoute)
router.use("/follows", followsRoute)
router.use("/courses", coursesRoute)
router.use("/ai-teacher", aiTeacherRoute)
router.use("/awards", awardsRoute)

// Post-event photo uploads. Shared with the volunteer tree — the controller
// reads the role off the session, so the same routes serve both. Mounted
// after /events so it doesn't shadow anything there.
router.use("/events", eventPhotosRoute)
