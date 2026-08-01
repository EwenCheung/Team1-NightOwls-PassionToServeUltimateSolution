import * as aiSettingsModel from "../../models/operator/ai_settings.model.js";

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
