import * as badgesModel from '../../models/volunteer/badges.model.js';

export const getBadges = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await badgesModel.getBadges(volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
