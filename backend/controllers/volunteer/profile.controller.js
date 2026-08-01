import OpenAI from "openai";
import * as profileModel from "../../models/volunteer/profile.model.js";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export const getProfile = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await profileModel.getProfile(volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const volunteer_id = req.session.user.volunteer_id;
    const updated = await profileModel.updateProfile(volunteer_id, req.file, req.body ?? {});
    if (!updated) return res.status(404).json({ error: "Profile not found" });
    return res.status(200).json({ message: "Profile updated successfully", profile: updated });
  } catch (err) {
    if (err.code === "LIMIT_FILE_SIZE")
      return res.status(413).json({ error: "File too large" });
    if (err.message === "No valid fields to update")
      return res.status(400).json({ error: err.message });
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
};

export const suggestSkills = async (req, res) => {
  const background = req.body?.background?.trim();
  if (!background) return res.status(400).json({ error: "background is required" });

  const prompt = `A volunteer for a nonprofit that runs events with and for its community in Singapore described themselves:

"${background}"

Suggest 3-6 skills relevant to volunteering that this person likely has, based on their background. Return a JSON array of short skill strings (no markdown, raw JSON only), e.g. ["Teaching", "First Aid"].`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });

    const skills = JSON.parse(completion.choices[0].message.content);
    if (!Array.isArray(skills)) throw new Error("not an array");
    return res.status(200).json({ skills });
  } catch (e) {
    console.error("Skill suggestion error:", e);
    return res.status(502).json({ error: "Failed to generate skill suggestions" });
  }
};
