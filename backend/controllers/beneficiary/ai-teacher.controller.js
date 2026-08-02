import * as coursesModel from "../../models/beneficiary/courses.model.js";
import { getAiSettings } from "../../helpers/aiSettings.js";

const AI_TEACHER_SERVICE_URL = process.env.AI_TEACHER_SERVICE_URL || "http://localhost:8000";

async function forward(path, req, res, body) {
  const url = `${AI_TEACHER_SERVICE_URL}${path}`;
  const init =
    req.method === "GET"
      ? { method: "GET" }
      : {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.AI_TEACHER_SERVICE_TOKEN
              ? { Authorization: `Bearer ${process.env.AI_TEACHER_SERVICE_TOKEN}` }
              : {}),
          },
          body: JSON.stringify(body ?? req.body),
        };

  let response;
  try {
    response = await fetch(url, init);
  } catch {
    res.status(502).json({ error: "ai_unavailable" });
    return;
  }
  const data = await response.json();
  res.status(response.status).json(data);
}

// The Python service has no database connection, and deliberately doesn't need
// one: this proxy is already the single point every chat request passes
// through, so it is the natural place to attach everything the teacher should
// know. Python receives plain optional fields and stays a pure function of its
// request.
//
// Two sources are merged here:
//   - the organisation's voice (ai_settings), so the teacher sounds like the
//     rest of the platform rather than like a generic chatbot;
//   - the course's own teaching profile, so a lesson on using a mouse and a
//     lesson on budgeting don't get identical assumptions about the learner.
//
// Enrichment is best-effort by design. A failed lookup must never cost the
// learner their answer — they are mid-video with a question, and a slightly
// less tailored reply beats an error every time.
export const postChat = async (req, res) => {
  const body = { ...req.body };

  try {
    const settings = await getAiSettings();
    if (settings.org_context?.trim()) body.orgContext = settings.org_context.trim();

    if (body.courseId != null) {
      const course = await coursesModel.getTeachingProfile(body.courseId);
      if (course) {
        if (course.title) body.courseTitle = course.title;
        if (course.teaching_persona?.trim()) body.persona = course.teaching_persona.trim();
        if (course.teaching_notes?.trim()) body.teachingNotes = course.teaching_notes.trim();
      }
    }
  } catch (e) {
    console.warn("[ai-teacher] could not attach teaching profile:", e.message);
  }

  // Not part of the Python contract, and it has served its purpose here.
  delete body.courseId;

  return forward("/chat", req, res, body);
};
