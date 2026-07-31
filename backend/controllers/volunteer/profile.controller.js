import * as profileModel from "../../models/volunteer/profile.model.js";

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
