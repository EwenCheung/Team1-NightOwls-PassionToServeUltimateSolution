import { Router } from "express";
import * as profileController from "../../controllers/operator/profile.controller.js";
import { upload } from "../../helpers/upload.js";

export const router = Router();

router.get("/", profileController.getProfile);
router.patch("/edit", upload.single("file"), profileController.updateProfilePg);
router.get("/all", profileController.getAllOperators);
