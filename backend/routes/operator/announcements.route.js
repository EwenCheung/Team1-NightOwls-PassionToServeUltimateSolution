import { Router } from "express";
import { upload } from "../../helpers/upload.js";
import * as announcementsController from "../../controllers/operator/announcements.controller.js"
import * as reachController from "../../controllers/operator/announcementReach.controller.js"

export const router = Router()
router.post("/post", upload.single("file"), announcementsController.postAnnouncement)
router.patch("/edit", upload.single("file"), announcementsController.editAnnouncement)
router.delete("/delete", announcementsController.deleteAnnouncement)
router.get("/recent", announcementsController.getRecentAnnouncements)
router.post("/rewrite-description", announcementsController.rewriteDescription)
router.post("/autofill-details", announcementsController.autofillDetails)

// Reach/read feedback — literal paths before the bare "/" handler.
router.get("/reach", reachController.getReach)
router.get("/read-stats", reachController.getReadStats)

router.get("/", announcementsController.getOperatorAnnouncements)
