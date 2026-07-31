import { Router } from "express";
import { getMatchedOpportunities } from "../../controllers/volunteer/match.controller.js";

export const router = Router();

router.get("/", getMatchedOpportunities);
