import { Router } from "express";
import * as announcementsController from "../../controllers/volunteer/announcements.controller.js";

export const router = Router();

// Literal paths before any param routes.
router.get("/unread-count", announcementsController.getUnreadCount);
router.post("/read", announcementsController.markRead);

router.get("/", announcementsController.getAllAnnouncements);
router.get("/assigned", announcementsController.getAssignedAnnouncements);
