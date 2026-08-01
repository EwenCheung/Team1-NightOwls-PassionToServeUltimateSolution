import * as coursesModel from "../../models/operator/courses.model.js";

export const listCoursesForTeaching = async (req, res) => {
  try {
    const courses = await coursesModel.listForTeaching();
    return res.status(200).json(courses);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

export const updateCourseTeachingProfile = async (req, res) => {
  try {
    const courseId = Number(req.params.courseId);
    if (!Number.isInteger(courseId)) {
      return res.status(400).json({ error: "Invalid course id" });
    }

    const { teaching_persona, teaching_notes, skills_taught, prerequisites } = req.body ?? {};
    const updated = await coursesModel.updateTeachingProfile(courseId, {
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
