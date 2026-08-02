import * as coursesModel from "../../models/operator/courses.model.js";

export const listTracksForTeaching = async (req, res) => {
  try {
    return res.status(200).json(await coursesModel.listTracksForTeaching());
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

export const updateTrackTeaching = async (req, res) => {
  try {
    const track = String(req.params.track || "").trim();
    if (!track) return res.status(400).json({ error: "Invalid track" });

    // updated_by comes from the session, never the body.
    const operatorID = req.session?.user?.operator_id;
    const { teaching_persona, teaching_notes } = req.body ?? {};

    const updated = await coursesModel.updateTrackTeaching(track, operatorID, {
      teaching_persona,
      teaching_notes,
    });
    return res.status(200).json(updated);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

export const updateCourseOverride = async (req, res) => {
  try {
    const courseId = Number(req.params.courseId);
    if (!Number.isInteger(courseId)) {
      return res.status(400).json({ error: "Invalid course id" });
    }

    const { teaching_persona, teaching_notes, skills_taught, prerequisites } = req.body ?? {};
    const updated = await coursesModel.updateCourseOverride(courseId, {
      teaching_persona,
      teaching_notes,
      skills_taught,
      prerequisites,
    });
    return res.status(200).json(updated);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};
