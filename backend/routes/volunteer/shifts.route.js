import { Router } from "express";
import * as shiftsController from "../../controllers/volunteer/shifts.controller.js";

export const router = Router();

router.get("/", shiftsController.getShifts);
router.get("/export", shiftsController.exportShifts);
