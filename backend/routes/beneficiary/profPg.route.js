import { Router } from "express";
import * as profPgController from "../../controllers/beneficiary/profPg.controller.js";
import { upload } from "../../helpers/upload.js";

export const router = Router();

router.get("/", profPgController.getProfilePg);
router.get("/registeredEvents", profPgController.getRegistrationsByBeneficiary);
router.patch("/", upload.single("file"), profPgController.updateProfilePg);
router.get("/favouritedEvents", profPgController.getFavouritesByBeneficiary);
router.get("/followedOperators", profPgController.getFollowsByBeneficiary);
