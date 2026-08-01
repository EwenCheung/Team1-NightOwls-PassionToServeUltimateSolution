import { Router } from "express";
import * as aiSettingsController from "../../controllers/operator/ai_settings.controller.js";

export const router = Router();

// Settings are global (one row for the whole organisation), so there is no
// :id — any operator reads and writes the same row, with updated_by recording
// who touched it last. See docs/feature/ai-config-settings/PLAN.md for why
// this isn't per-operator.
router.get("/", aiSettingsController.getAiSettings);
router.put("/", aiSettingsController.updateAiSettings);
