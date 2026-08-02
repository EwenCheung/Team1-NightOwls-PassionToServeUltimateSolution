import OpenAI from "openai";
import { composePrompt, DEFAULT_MODEL } from "../../helpers/aiSettings.js";
import { buildEventRewriteTask, EVENT_REWRITE_CONTRACT } from "../../utils/eventRewritePrompt.js";
import * as eventsModel from "../../models/operator/events.model.js";
import { HttpError } from "../../helpers/HttpError.js";
import { buildIcsFromEvents } from "../../helpers/exportIcs.js";
import { SELECT_TYPES } from "../../models/forms.model.js";
import fs from "fs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export const getEventByOperatorID = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const page = req.query.page ? parseInt(req.query.page) : 1;
    const numPerPage = req.query.numPerPage
      ? parseInt(req.query.numPerPage)
      : 6;
    const events = await eventsModel.getEventByOperatorID(operatorID, page, numPerPage);

    return res.status(200).json(events);
  } catch (e) {
    return res
      .status(500)
      .json({ error: "Failed to retrieve events.", details: e.message });
  }
};

export const createEvent = async (req, res) => {
  try {
    const event = { ...req.body, operator_id: req.session.user.operator_id };
    const result = await eventsModel.insertEvent(event, req.file);
    return res.status(201).json({ event_id: result[0]?.event_id });
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Failed to insert event", detail: err.message });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { ...fields } = req.body;
    const event_id = req.params.id;
    const poster = req.file;
    await eventsModel.updateEvent(operatorID, event_id, fields, poster);
    return res.status(200).json({ message: "Event updated successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const publishEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    // Defaults to false: publishing must never silently broadcast to every
    // beneficiary. The operator opts in explicitly per publish.
    const announce = req.body?.announce === true;
    const result = await eventsModel.publishEvent(operatorID, req.params.id, announce);
    return res.status(200).json(result[0]);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

// What the "End Event" confirmation shows before anything is written.
export const getCompletionPreview = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const preview = await eventsModel.getCompletionPreview(operatorID, req.params.id);
    return res.status(200).json(preview);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

// The End Event button. Releases volunteer hours and participant certificates
// together and stamps the event. Safe to call more than once — re-running tops
// up anyone marked present since the last run.
export const completeEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    // Optional per-volunteer hour overrides from the Volunteers tab. Omitted
    // volunteers fall back to the event's duration, server-side.
    const volunteers = Array.isArray(req.body?.volunteers) ? req.body.volunteers : null;
    // Left undefined when the caller doesn't say, so the model falls back to
    // the category default rather than this endpoint inventing a policy.
    const issueCertificates =
      typeof req.body?.issue_certificates === "boolean" ? req.body.issue_certificates : undefined;

    const result = await eventsModel.completeEvent(operatorID, req.params.id, {
      volunteers,
      issueCertificates,
    });
    return res.status(200).json(result);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

export const unpublishEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const result = await eventsModel.unpublishEvent(operatorID, req.params.id);
    return res.status(200).json(result[0]);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    await eventsModel.deleteEvent(req.params.id, operatorID);
    return res.status(200).json({ message: "Event deleted successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getLatestEvent = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const results = await eventsModel.getLatestEvent(operatorID);
    return res.status(200).json(results);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getRecentEvents = async (req, res) => {
  try {
    const { numEvents } = req.query;
    const operatorID = req.session?.user?.operator_id;
    const results = await eventsModel.getRecentEvents(operatorID, numEvents);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getOperatorEventsFiltered = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;

    const filters = {
      start_ts: req.query.start_ts,
      end_ts: req.query.end_ts,
      status: req.query.status,
      searchterm: req.query.searchterm,
      page: req.query.page ? parseInt(req.query.page) : undefined,
      numPerPage: req.query.numPerPage
        ? parseInt(req.query.numPerPage)
        : undefined,
    };
    const events = await eventsModel.getEventsFiltered(operatorID, filters);

    return res.status(200).json(events);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const exportCalendar = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;

    const events = await eventsModel.getEventByOperatorID(operatorID);

    const ics = buildIcsFromEvents(events.data, {
      calendarName: "Events",
    });
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="events_export.ics"'
    );
    return res.status(200).send(ics);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getOperatorEventByEventID = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { event_id } = req.query;
    const events = await eventsModel.getOperatorEventByEventID(operatorID, event_id);

    return res.status(200).json(events);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const rewriteDescription = async (req, res) => {
  const title = req.body?.title?.trim();
  const description = req.body?.description?.trim();
  const category = req.body?.category?.trim();
  if (!description) {
    return res.status(400).json({ error: "description is required" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI rewrite isn't configured (no OPENAI_API_KEY)" });
  }

  // The organisation description and the "write simply, readers aren't fluent
  // English speakers" instruction used to be hardcoded here. Both now come
  // from ai_settings via composePrompt, so the NGO can change how this reads
  // without a code change.
  //
  // The task body lives in utils/eventRewritePrompt.js so the settings
  // screen's preview runs this exact prompt rather than an approximation.
  const prompt = await composePrompt("event_rewrite", {
    task: buildEventRewriteTask({ title, description, category }),
    contract: EVENT_REWRITE_CONTRACT,
  });

  try {
    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });
    const rewritten = completion.choices[0].message.content.trim();
    return res.status(200).json({ description: rewritten });
  } catch (e) {
    console.error("Description rewrite error:", e);
    return res.status(502).json({ error: "Failed to rewrite description" });
  }
};

// Mirrors frontend/src/components/Modal/NewEventForm.vue's CATEGORY_OPTIONS
// and frontend/src/constants/interests.js's ALL_INTEREST_TAGS — kept as a
// plain list here since backend/frontend are separate packages and this is
// only used to validate/prompt, not to render UI.
const VALID_CATEGORIES = ["distribution", "wellness", "skill_enhancement"];
const VALID_INTEREST_TAGS = [
  "computer_literacy", "language_literacy", "financial_literacy",
  "sports_fitness", "health_wellness", "social_activities", "arts_creativity",
];

export const autofillDetails = async (req, res) => {
  const description = req.body?.description?.trim();
  if (!description) {
    return res.status(400).json({ error: "description is required" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI autofill isn't configured (no OPENAI_API_KEY)" });
  }

  const task = `A nonprofit event organiser wrote this event description:

"${description}"

Based on it, suggest values for the event's other fields.

Category meanings: distribution = giving away pre-loved items; wellness = yoga/zumba/meditation/fitness sessions; skill_enhancement = teaching computer/language/financial literacy.
Only include interest_tags that clearly match the description's actual content — an empty array is fine if nothing clearly matches.
skills_needed and languages_needed describe what the VOLUNTEERS need (to help run/teach the event), not what community members will learn.`;

  const CONTRACT = `Respond with ONLY raw JSON, no markdown, in this exact shape:
{
  "title": "<short event name, max 40 characters, no quotes>",
  "subheader": "<short one-line tagline, max ~60 characters>",
  "category": "<one of: distribution, wellness, skill_enhancement — or null if genuinely unclear>",
  "interest_tags": [<0 or more of: computer_literacy, language_literacy, financial_literacy, sports_fitness, health_wellness, social_activities, arts_creativity>],
  "skills_needed": [<0-4 short skill labels a VOLUNTEER helping run this specific event would need, e.g. "Teaching", "Translation", "First Aid", "Event Setup", "Patience with Beginners" — grounded in what this event actually involves, not generic filler>],
  "languages_needed": [<0 or more specific languages, ONLY if the description clearly implies volunteers need to speak a particular language to help community members — leave empty if there's no such signal, don't guess>]
}`;

  const prompt = await composePrompt("event_autofill", { task, contract: CONTRACT });

  try {
    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });
    const text = completion.choices[0].message.content.trim();
    const jsonText = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(jsonText);

    const cleanTagList = (arr, max) =>
      Array.isArray(arr)
        ? arr.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim().slice(0, 40)).slice(0, max)
        : [];

    return res.status(200).json({
      title: typeof parsed.title === "string" ? parsed.title.trim().slice(0, 40) : "",
      subheader: typeof parsed.subheader === "string" ? parsed.subheader.trim() : "",
      category: VALID_CATEGORIES.includes(parsed.category) ? parsed.category : "",
      interest_tags: Array.isArray(parsed.interest_tags)
        ? parsed.interest_tags.filter((t) => VALID_INTEREST_TAGS.includes(t))
        : [],
      skills_needed: cleanTagList(parsed.skills_needed, 4),
      languages_needed: cleanTagList(parsed.languages_needed, 4),
    });
  } catch (e) {
    console.error("Autofill details error:", e);
    return res.status(502).json({ error: "Failed to autofill details" });
  }
};

export const suggestFormQuestions = async (req, res) => {
  const title = req.body?.title?.trim();
  const description = req.body?.description?.trim();
  const category = req.body?.category?.trim();
  if (!title && !description) {
    return res.status(400).json({ error: "title or description is required" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI suggestions aren't configured (no OPENAI_API_KEY)" });
  }

  const task = `A nonprofit event organiser is building the sign-up form for this event:
${title ? `\nTitle: "${title}"` : ""}${category ? `\nCategory: ${category}` : ""}${description ? `\nDescription: "${description}"` : ""}

The sign-up form already automatically collects Name, Email, and Telegram — don't suggest questions that ask for those again.

Suggest 3-5 additional custom questions that would help the organiser understand more about who's signing up for THIS specific event — things like experience level, expectations, accessibility or dietary needs, relevant background — grounded in what this particular event actually is, not generic filler that could apply to any event.

Each question should also pick the best answer type:
- "text": genuinely open-ended questions (e.g. "what would you like to learn") where a fixed set of answers wouldn't fit.
- "dropdown": the answer is one of a natural set of 3-6 mutually-exclusive options (e.g. experience level) — prefer this over "single_select" once there are more than ~4 options, to keep the form compact.
- "single_select": a small set (2-4) of mutually-exclusive options where seeing them all at once helps (e.g. yes/no/maybe).
- "multi_select": multiple answers can genuinely apply at once (e.g. dietary restrictions, interests).
When the type isn't "text", include 2-6 "options".`;

  const CONTRACT = `Respond with ONLY raw JSON, no markdown, as an array in this exact shape:
[{ "label": "<the question, phrased for the participant>", "maxLen": <expected answer length in characters, 30-300>, "required": <true only if the organiser genuinely needs this to run the event safely/well, otherwise false>, "type": "text | dropdown | single_select | multi_select", "options": [<omit or empty for type "text">] }]`;

  const prompt = await composePrompt("event_form_questions", { task, contract: CONTRACT });

  try {
    const completion = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
    });
    const text = completion.choices[0].message.content.trim();
    const jsonText = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) throw new Error("not an array");

    const questions = parsed
      .filter((q) => q && typeof q.label === "string" && q.label.trim())
      .slice(0, 5)
      .map((q) => {
        const options = Array.isArray(q.options)
          ? q.options.filter((o) => typeof o === "string" && o.trim()).map((o) => o.trim()).slice(0, 6)
          : [];
        // Fall this one question back to plain text rather than dropping the
        // whole suggestion batch over one malformed entry.
        const validType = SELECT_TYPES.includes(q.type) && options.length >= 2;
        return {
          label: q.label.trim(),
          maxLen: Number.isFinite(q.maxLen) ? Math.min(Math.max(Math.round(q.maxLen), 30), 300) : 150,
          required: q.required === true,
          type: validType ? q.type : "text",
          options: validType ? options : [],
        };
      });

    return res.status(200).json({ questions });
  } catch (e) {
    console.error("Suggest form questions error:", e);
    return res.status(502).json({ error: "Failed to suggest questions" });
  }
};


export const exportParticipant = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { event_id } = req.query;
    const filePath = await eventsModel.exportParticipant(operatorID, event_id);
    res.download(filePath, (err) => {
      if (err) {
        return res.status(500).json({ error: "Failed to download file" });
      }

      fs.unlinkSync(filePath);
    });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
