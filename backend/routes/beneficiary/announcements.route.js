import { Router } from "express";
import * as announcementsController from "../../controllers/beneficiary/announcements.controller.js"

export const router = Router()
router.get("/", announcementsController.getAllAnnouncements)
router.get("/following", announcementsController.getFollowingAnnouncements)
router.get("/registered", announcementsController.getRegisteredAnnouncements)
