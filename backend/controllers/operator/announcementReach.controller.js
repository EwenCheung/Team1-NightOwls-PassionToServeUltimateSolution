import * as reachModel from "../../models/operator/announcementReach.model.js";

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

// How many people a given audience would reach, so the operator can see
// that before sending rather than guessing.
export const getReach = handle(async (req, res) => {
  const { audience, event_id: eventId } = req.query;
  const reach = await reachModel.getReachForAudience(audience, eventId || null);
  return res.status(200).json(reach);
});

// Read counts for announcements this operator has already sent.
export const getReadStats = handle(async (req, res) => {
  const operatorID = req.session?.user?.operator_id;
  const stats = await reachModel.getReadStatsForOperator(operatorID);
  return res.status(200).json({ stats });
});
