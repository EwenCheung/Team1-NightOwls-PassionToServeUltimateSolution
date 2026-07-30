import { Router } from "express";
import { upload } from "../../helpers/upload.js";
import * as announcementsController from "../../controllers/operator/announcements.controller.js"

export const router = Router()
router.post("/post", upload.single("file"), announcementsController.postAnnouncement)
router.patch("/edit", upload.single("file"), announcementsController.editAnnouncement)
router.delete("/delete", announcementsController.deleteAnnouncement)
router.get("/recent", announcementsController.getRecentAnnouncements)
router.get("/", announcementsController.getOperatorAnnouncements)
