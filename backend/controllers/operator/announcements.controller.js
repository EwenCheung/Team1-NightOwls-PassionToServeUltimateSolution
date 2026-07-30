import * as announcementsModel from "../../models/operator/announcements.models.js";

export const postAnnouncement = async (req, res) => {
  try {
    const { event_id, title, description, type, audience } = req.body;
    const operatorID = req.session?.user?.operator_id;
    const results = await announcementsModel.postAnnouncement(
      operatorID,
      event_id,
      title,
      description,
      type,
      audience
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const editAnnouncement = async (req, res) => {
  try {
    const { announcementID, ...fields } = req.body;
    const operatorID = req.session?.user?.operator_id;
    if (!announcementID) {
      return res.status(400).json({ error: "announcementID is required" });
    }
    if (Object.keys(fields).length === 0) {
      console.log("no updates");
      return res.status(400).json({ error: "no updates" });
    }
    const results = await announcementsModel.editAnnouncement(
      announcementID,
      operatorID,
      fields
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const deleteAnnouncement = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { announcementID } = req.query;
    const results = await announcementsModel.deleteAnnouncement(
      announcementID,
      operatorID
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getRecentAnnouncements = async (req, res) => {
  try {
    const { numAnnouncements } = req.query;
    const operatorID = req.session?.user?.operator_id;
    const results = await announcementsModel.getRecentAnnouncements(
      operatorID,
      numAnnouncements
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getOperatorAnnouncements = async (req, res) => {
  try {
    let { page, numPerPage } = req.query;
    if (isNaN(page) || page < 1) {
      page = 1;
    }
    if (isNaN(numPerPage) || numPerPage < 1 || numPerPage > 50) {
      numPerPage = 4;
    }
    const operatorID = req.session?.user?.operator_id;
    const results = await announcementsModel.getOperatorAnnouncements(
      page,
      numPerPage,
      operatorID
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
