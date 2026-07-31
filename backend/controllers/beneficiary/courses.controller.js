import * as coursesModel from "../../models/beneficiary/courses.model.js";
import * as notesModel from "../../models/beneficiary/courseNotes.model.js";
import * as quizModel from "../../models/beneficiary/courseQuiz.model.js";
import * as personalNotesModel from "../../models/beneficiary/personalNotes.model.js";
import { SUPPORTED_LANGUAGES } from "../../helpers/languages.js";

export const getCourses = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const tracks = await coursesModel.getCoursesWithProgress(beneficiaryID);
    return res.status(200).json({ tracks });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getCourseById = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const course = await coursesModel.getCourseWithStatus(beneficiaryID, req.params.id);
    return res.status(200).json(course);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const completeCourse = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const result = await coursesModel.markComplete(beneficiaryID, req.params.id);
    return res.status(200).json(result);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

// Timestamped captions for the AI teacher chat panel's proactive
// windowing. 422 = video has no captions, a normal/expected state, not
// a crash — the frontend shows "can't discuss this video yet" and the
// rest of the page (video, notes, quiz) keeps working regardless.
export const getTranscript = async (req, res) => {
  try {
    const transcript = await coursesModel.getCourseTranscript(req.params.id);
    return res.status(200).json({ transcript });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

const validLang = (lang) => (lang && SUPPORTED_LANGUAGES[lang] ? lang : "en");

export const getNotes = async (req, res) => {
  try {
    const lang = validLang(req.query.lang);
    const notes = await notesModel.getNotes(req.params.id, lang);
    return res.status(200).json(notes);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const generateNotes = async (req, res) => {
  try {
    const lang = validLang(req.body?.lang);
    const notes = await notesModel.generateNotes(req.params.id, lang);
    return res.status(200).json(notes);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getAllNotes = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const notes = await notesModel.getAllReadyNotesForBeneficiary(beneficiaryID);
    return res.status(200).json({ notes });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getPersonalNote = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const note = await personalNotesModel.getPersonalNote(beneficiaryID, req.params.id);
    return res.status(200).json(note);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const savePersonalNote = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const saved = await personalNotesModel.savePersonalNote(
      beneficiaryID,
      req.params.id,
      req.body?.content ?? ""
    );
    return res.status(200).json(saved);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getAllPersonalNotes = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const notes = await personalNotesModel.getAllPersonalNotes(beneficiaryID);
    return res.status(200).json({ notes });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const getQuiz = async (req, res) => {
  try {
    const quiz = await quizModel.getQuiz(req.params.id);
    return res.status(200).json(quiz);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const generateQuiz = async (req, res) => {
  try {
    const quiz = await quizModel.generateQuiz(req.params.id);
    return res.status(200).json(quiz);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};
