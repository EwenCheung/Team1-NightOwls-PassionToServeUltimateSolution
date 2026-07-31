import { Router } from "express";
import * as opportunitiesController from "../../controllers/volunteer/opportunities.controller.js";

export const router = Router();

router.get("/",                      opportunitiesController.listOpportunities);
router.post("/:eventId/signup",      opportunitiesController.signUp);
router.delete("/:eventId/signup",    opportunitiesController.withdraw);
