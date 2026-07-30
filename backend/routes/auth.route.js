import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";

export const router = Router();

router.get("/login/operator", authController.operatorlogin);
router.get("/login/beneficiary", authController.beneficiarylogin);
router.get("/callback", authController.callback);
router.get("/session", authController.session);
router.get("/me", authController.me);
router.get("/logout", authController.logout);
