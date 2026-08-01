import { Router } from "express";
import * as profileController from "../../controllers/volunteer/profile.controller.js";
import { upload } from "../../helpers/upload.js";

export const router = Router();

router.get("/",    profileController.getProfile);
router.patch("/",  upload.single("file"), profileController.updateProfile);
router.post("/suggest-skills", profileController.suggestSkills);
