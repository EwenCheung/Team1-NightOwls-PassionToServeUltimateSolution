import { Router } from "express";
import * as announcementsController from "../../controllers/beneficiary/announcements.controller.js"

export const router = Router()

// Literal paths first, so they aren't swallowed by any future param route.
router.get("/unread-count", announcementsController.getUnreadCount)
router.post("/read", announcementsController.markRead)

router.get("/", announcementsController.getAllAnnouncements)
// Deprecated: the follow feature was removed from the product, so this now
// returns the same list as "/". Kept so an older client doesn't 404.
router.get("/following", announcementsController.getFollowingAnnouncements)
router.get("/registered", announcementsController.getRegisteredAnnouncements)
