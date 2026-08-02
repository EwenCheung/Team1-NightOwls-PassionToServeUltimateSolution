import { Router } from "express";
import * as awardsController from "../../controllers/beneficiary/awards.controller.js";

export const router = Router();

// Badges, track certificates and event participation certificates, plus
// per-track progress so the page isn't empty for a learner who's just started.
router.get("/", awardsController.getAwards);
router.get("/certificates/:certificateId", awardsController.getCertificate);
