import { Router } from "express";
import * as certificatesController from "../../controllers/volunteer/certificates.controller.js";

export const router = Router();

router.get("/", certificatesController.getCertificates);
