import * as profPgModel from "../../models/beneficiary/profPg.model.js";
import { HttpError } from "../../helpers/HttpError.js";

export const getProfilePg = async (req, res) => {
  try {
    const beneficiary_id = req.session?.user?.beneficiary_id;
    const profileData = await profPgModel.getProfilePg(beneficiary_id);
    return res.status(200).json(profileData);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getRegistrationsByBeneficiary = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await profPgModel.getRegistrationsByBeneficiary(beneficiaryID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

const jsonEncodedFields = ["interests", "activity_tags", "starting_knowledge"];

export const updateProfilePg = async (req, res, next) => {
  try {
    const beneficiary_id = req.session.user.beneficiary_id;

    const payload = { ...(req.body || {}) };
    for (const field of jsonEncodedFields) {
      if (typeof payload[field] === "string") {
        try {
          payload[field] = JSON.parse(payload[field]);
        } catch {
          return res.status(400).json({ error: `Invalid JSON for field "${field}"` });
        }
      }
    }

    const updated = await profPgModel.updateProfilePg(
      beneficiary_id,
      req.file,
      payload
    );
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

export const getFavouritesByBeneficiary = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await profPgModel.getFavouritesByBeneficiary(beneficiaryID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getFollowsByBeneficiary = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await profPgModel.getFollowsByBeneficiary(beneficiaryID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
