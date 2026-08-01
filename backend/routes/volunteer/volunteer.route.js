import { Router } from "express";
export const router = Router();

import { router as profileRoute }       from "./profile.route.js";
import { router as opportunitiesRoute } from "./opportunities.route.js";
import { router as shiftsRoute }        from "./shifts.route.js";
import { router as certificatesRoute }  from "./certificates.route.js";
import { router as matchRoute }         from "./match.route.js";
import { router as badgesRoute }        from "./badges.route.js";
import { router as tasksRoute }         from "./tasks.route.js";
import { router as announcementsRoute } from "./announcements.route.js";

router.use("/profile",       profileRoute);
router.use("/opportunities", opportunitiesRoute);
router.use("/shifts",        shiftsRoute);
router.use("/certificates",  certificatesRoute);
router.use("/match",         matchRoute);
router.use("/badges",        badgesRoute);
router.use("/tasks",         tasksRoute);
router.use("/announcements", announcementsRoute);
