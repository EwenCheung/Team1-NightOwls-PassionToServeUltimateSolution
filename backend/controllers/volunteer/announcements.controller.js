import * as announcementsModel from "../../models/volunteer/announcements.model.js";

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getAllAnnouncements = handle(async (req, res) => {
  const { page = 1, numPerPage = 4 } = req.query;
  const volunteerID = req.session?.user?.volunteer_id;
  const results = await announcementsModel.getAllAnnouncements(page, numPerPage, volunteerID);
  return res.status(200).json(results);
});

export const getAssignedAnnouncements = handle(async (req, res) => {
  const { page = 1, numPerPage = 4 } = req.query;
  const volunteerID = req.session?.user?.volunteer_id;
  const results = await announcementsModel.getAssignedAnnouncements(page, numPerPage, volunteerID);
  return res.status(200).json(results);
});

export const getUnreadCount = handle(async (req, res) => {
  const volunteerID = req.session?.user?.volunteer_id;
  const count = await announcementsModel.getUnreadCount(volunteerID);
  return res.status(200).json({ count });
});

export const markRead = handle(async (req, res) => {
  const volunteerID = req.session?.user?.volunteer_id;
  const { announcementIds } = req.body ?? {};
  const result = await announcementsModel.markRead(volunteerID, announcementIds);
  return res.status(200).json({ ok: true, ...result });
});
