import { Router } from "express";
import * as attendanceController from "../../controllers/operator/attendance.controller.js"

export const router = Router()

router.get("/event", attendanceController.getRegistrationsByEvent)
router.patch("/present", attendanceController.markPresent)
router.patch("/absent", attendanceController.markAbsent)
router.delete("/unregister", attendanceController.unregisterBeneficiary)
router.get("/beneficiary", attendanceController.getRegistrationsByEventByBeneficiary)
