import { Router } from "express";
import * as certificatesController from "../../controllers/operator/certificates.controller.js";

export const router = Router();

router.post("/issue", certificatesController.issueHours);
router.post("/event/:eventId/complete", certificatesController.completeEvent);
router.get("/event/:eventId", certificatesController.listForEvent);

// Participation certificates for beneficiaries. Issuing happens through
// POST /operator/events/:id/complete ("End Event") rather than here — these
// are the read and the single-certificate undo.
router.get("/event/:eventId/beneficiaries", certificatesController.listBeneficiaryCertificates);
router.delete("/beneficiary/:certificateId", certificatesController.revokeBeneficiaryCertificate);
