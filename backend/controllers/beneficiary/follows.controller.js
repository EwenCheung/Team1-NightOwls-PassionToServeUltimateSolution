import * as followsModel from "../../models/beneficiary/follows.model.js";

export const followOperator = async (req, res) => {
  try {
    const { operatorID } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await followsModel.followOperator(beneficiaryID, operatorID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const unfollowOperator = async (req, res) => {
  try {
    const { operatorID } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await followsModel.unfollowOperator(beneficiaryID, operatorID);
    return res.status(200).json({ message: "Unfollowed operator successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const bulkFollow = async (req, res) => {
  try {
    const { cbd } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await followsModel.bulkFollow(beneficiaryID, cbd);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
