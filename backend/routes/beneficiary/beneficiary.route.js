import { Router } from "express";
export const router = Router()

import { router as announcementsRoute } from "./announcements.route.js";
import { router as eventsRoute } from "./events.route.js";
import { router as profPgRoute } from "./profPg.route.js";
import { router as followsRoute } from "./follows.route.js";
import { router as coursesRoute } from "./courses.route.js";
import { router as aiTeacherRoute } from "./ai-teacher.route.js";
import { router as awardsRoute } from "./awards.route.js";

router.use("/announcements", announcementsRoute)
router.use("/events", eventsRoute)
router.use("/profPg", profPgRoute)
router.use("/follows", followsRoute)
router.use("/courses", coursesRoute)
router.use("/ai-teacher", aiTeacherRoute)
router.use("/awards", awardsRoute)
