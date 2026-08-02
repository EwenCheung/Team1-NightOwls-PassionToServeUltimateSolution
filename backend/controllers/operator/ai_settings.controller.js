import OpenAI from "openai";
import * as aiSettingsModel from "../../models/operator/ai_settings.model.js";
// Aliased: this module also exports a controller called getAiSettings.
import {
  buildPrompt,
  getAiSettings as readCachedSettings,
  DEFAULT_SETTINGS,
  DEFAULT_MODEL,
} from "../../helpers/aiSettings.js";
import {
  buildEventRewriteTask,
  EVENT_REWRITE_CONTRACT,
  PREVIEW_SAMPLE_EVENT,
} from "../../utils/eventRewritePrompt.js";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export const getAiSettings = async (req, res) => {
  try {
    const result = await aiSettingsModel.getSettings();
    return res.status(200).json(result);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

export const updateAiSettings = async (req, res) => {
  try {
    // updated_by comes from the session, never the body — otherwise anyone
    // could attribute their edit to a colleague.
    const operatorID = req.session?.user?.operator_id;
    const { org_context, house_rules, tone, beneficiary_reading_level } = req.body ?? {};

    const updated = await aiSettingsModel.updateSettings(operatorID, {
      org_context,
      house_rules,
      tone,
      beneficiary_reading_level,
    });

    return res.status(200).json(updated);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

// Renders what the operator's UNSAVED edits would produce, against a fixed
// sample event. Two deliberate choices:
//
//  - it runs a real model call, because a fake preview would be worse than
//    none — the whole point is to see the effect before committing to it;
//  - the sample event is fixed, so pressing Preview twice with one setting
//    changed differs only by that setting.
//
// It also returns the assembled prompt, which backs the "see exactly what the
// AI is told" disclosure — the transparency half of the design, without
// letting anyone edit the parts that would break parsing.
export const previewAiSettings = async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "AI isn't configured on this server (no OPENAI_API_KEY)" });
    }

    // Same validation as a save: previewing something you couldn't save would
    // be misleading.
    const patch = aiSettingsModel.clean(req.body ?? {});
    const saved = await readCachedSettings();
    const settings = { ...DEFAULT_SETTINGS, ...saved, ...patch };

    const prompt = buildPrompt(settings, "event_rewrite", {
      task: buildEventRewriteTask(PREVIEW_SAMPLE_EVENT),
      contract: EVENT_REWRITE_CONTRACT,
    });

    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    return res.status(200).json({
      sample: PREVIEW_SAMPLE_EVENT,
      prompt,
      output: completion.choices[0].message.content.trim(),
    });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    console.error("AI settings preview error:", e);
    return res.status(502).json({ error: "Couldn't generate a preview — try again" });
  }
};
