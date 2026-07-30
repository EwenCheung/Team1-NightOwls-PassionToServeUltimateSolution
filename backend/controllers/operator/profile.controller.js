import * as profileModel from "../../models/operator/profile.models.js";

export const getProfile = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const profileData = await profileModel.getProfile(operatorID);
    return res.status(200).json(profileData);
  } catch (error) {
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const updateProfilePg = async (req, res, next) => {
  try {
    const operator_id = req.session.user.operator_id;

    const updated = await profileModel.updateProfilePg(operator_id, req.file);
    if (!updated) return res.status(404).json({ error: "Profile not found" });

    return res
      .status(200)
      .json({ message: "Profile updated successfully", profile: updated });
  } catch (err) {
    if (err.code === "LIMIT_FILE_SIZE")
      return res.status(413).json({ error: "File too large" });
    if (err.message === "No valid fields to update")
      return res.status(400).json({ error: err.message });
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
};

export const getAllOperators = async (req, res) => {
  try {
    const operators = await profileModel.getAllOperators();
    return res.status(200).json(operators);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    } else {
      return res.status(500).json({ error: "Internal Server Error" });
    }
  }
};
