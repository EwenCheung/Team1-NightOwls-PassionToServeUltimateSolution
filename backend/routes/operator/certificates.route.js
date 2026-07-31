import { Router } from "express";
import * as certificatesController from "../../controllers/operator/certificates.controller.js";

export const router = Router();

router.post("/issue", certificatesController.issueHours);
router.get("/event/:eventId", certificatesController.listForEvent);
