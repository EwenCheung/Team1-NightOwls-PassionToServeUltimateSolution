import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";

export const router = Router();

router.post("/verify", authController.verify);
router.get("/me", authController.me);
router.get("/logout", authController.logout);
