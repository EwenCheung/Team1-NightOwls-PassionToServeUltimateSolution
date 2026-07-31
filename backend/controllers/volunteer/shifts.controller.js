import * as shiftsModel from "../../models/volunteer/shifts.model.js";

export const getShifts = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await shiftsModel.getShifts(volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
