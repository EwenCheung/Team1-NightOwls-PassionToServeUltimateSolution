import * as shiftsModel from "../../models/volunteer/shifts.model.js";
import { buildIcsFromEvents } from "../../helpers/exportIcs.js";

export const getShifts = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const data = await shiftsModel.getShifts(volunteer_id);
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};

// Exports the volunteer's shifts as a .ics file. Volunteers are the one role
// without a calendar page — they get a list of shifts instead — so export is
// how their commitments reach the calendar app they actually check. Reuses
// getShifts rather than adding a query: it already filters to pending and
// confirmed assignments (a cancelled shift shouldn't land in anyone's diary)
// and returns the event fields the ICS builder reads.
export const exportShifts = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const shifts = await shiftsModel.getShifts(volunteer_id);

    const ics = buildIcsFromEvents(shifts, { calendarName: "My Shifts" });
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="my_shifts.ics"');
    return res.status(200).send(ics);
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
