import OpenAI from "openai";
import * as announcementsModel from "../../models/operator/announcements.models.js";
import { AUDIENCES, VALID_AUDIENCES, EVENT_SCOPED_AUDIENCES } from "../../helpers/announcementAudiences.js";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const VALID_TYPES = ["update", "cancelled", "rescheduled", "new_event"];

export const rewriteDescription = async (req, res) => {
  const title = req.body?.title?.trim();
  const body = req.body?.body?.trim();
  const eventTitle = req.body?.eventTitle?.trim();
  if (!body) {
    return res.status(400).json({ error: "body is required" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI rewrite isn't configured (no OPENAI_API_KEY)" });
  }

  const prompt = `You are helping a nonprofit event organiser (Passion to Serve, running events with and for its community in Singapore) rewrite a rough in-app announcement into a clear, warm, inviting one.
${title ? `\nCurrent title: "${title}"` : ""}${eventTitle ? `\nRelated event: "${eventTitle}"` : ""}
Rough announcement written by the organiser:
"${body}"

Many readers are community members in Singapore and not all are fluent in English, so write in simple, warm language. Avoid idioms and jargon. Keep every concrete fact from the original (dates, times, what changed, what to do) — don't invent new facts.

Write it as 1-3 short sentences or short paragraphs, whichever suits the length and content of the original. Plain text only, no markdown, no bullets, no quotes around the output, no labels.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });
    const rewritten = completion.choices[0].message.content.trim();
    return res.status(200).json({ description: rewritten });
  } catch (e) {
    console.error("Announcement rewrite error:", e);
    return res.status(502).json({ error: "Failed to rewrite announcement" });
  }
};

export const autofillDetails = async (req, res) => {
  const body = req.body?.body?.trim();
  const eventSelected = req.body?.eventSelected === true;
  if (!body) {
    return res.status(400).json({ error: "body is required" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI autofill isn't configured (no OPENAI_API_KEY)" });
  }

  // Event-scoped audiences only mean something with an event attached —
  // structurally excluded from what the model is offered rather than
  // filtered after the fact, so there's nothing to guess wrong.
  const audienceChoices = eventSelected
    ? VALID_AUDIENCES
    : VALID_AUDIENCES.filter((a) => !EVENT_SCOPED_AUDIENCES.includes(a));

  const prompt = `A nonprofit event organiser (Passion to Serve, running events with and for its community in Singapore) wrote this in-app announcement:

"${body}"

Based on it, suggest values for the announcement's other fields. Respond with ONLY raw JSON, no markdown, in this exact shape:
{
  "title": "<short title, max ~30 characters, no quotes>",
  "audience": "<one of: ${audienceChoices.join(", ")} — or null if genuinely unclear>",
  "type": "<one of: update, cancelled, rescheduled, new_event — or null if genuinely unclear>"
}

Audience meanings: all_beneficiaries = every community member; all_volunteers = every volunteer; everyone = both.${eventSelected ? " event_participants = community members registered for the attached event; event_volunteers = volunteers assigned to the attached event." : ""}
Type meanings: update = a general update; cancelled = the event/activity is being called off; rescheduled = date/time changed; new_event = announcing a newly published event.
Only suggest a type if the wording clearly implies it — an ordinary update should map to "update", not be left null just because it's not exciting.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
    });
    const text = completion.choices[0].message.content.trim();
    const jsonText = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const parsed = JSON.parse(jsonText);

    return res.status(200).json({
      title: typeof parsed.title === "string" ? parsed.title.trim().slice(0, 60) : "",
      audience: audienceChoices.includes(parsed.audience) ? parsed.audience : "",
      type: VALID_TYPES.includes(parsed.type) ? parsed.type : "",
    });
  } catch (e) {
    console.error("Announcement autofill error:", e);
    return res.status(502).json({ error: "Failed to autofill announcement details" });
  }
};

export const postAnnouncement = async (req, res) => {
  try {
    const { event_id, title, description, type, audience } = req.body;
    const operatorID = req.session?.user?.operator_id;
    const results = await announcementsModel.postAnnouncement(
      operatorID,
      event_id,
      title,
      description,
      type,
      audience
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const editAnnouncement = async (req, res) => {
  try {
    const { announcementID, ...fields } = req.body;
    const operatorID = req.session?.user?.operator_id;
    if (!announcementID) {
      return res.status(400).json({ error: "announcementID is required" });
    }
    if (Object.keys(fields).length === 0) {
      console.log("no updates");
      return res.status(400).json({ error: "no updates" });
    }
    const results = await announcementsModel.editAnnouncement(
      announcementID,
      operatorID,
      fields
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const deleteAnnouncement = async (req, res) => {
  try {
    const operatorID = req.session?.user?.operator_id;
    const { announcementID } = req.query;
    const results = await announcementsModel.deleteAnnouncement(
      announcementID,
      operatorID
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getRecentAnnouncements = async (req, res) => {
  try {
    const { numAnnouncements } = req.query;
    const operatorID = req.session?.user?.operator_id;
    const results = await announcementsModel.getRecentAnnouncements(
      operatorID,
      numAnnouncements
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getOperatorAnnouncements = async (req, res) => {
  try {
    let { page, numPerPage } = req.query;
    if (isNaN(page) || page < 1) {
      page = 1;
    }
    if (isNaN(numPerPage) || numPerPage < 1 || numPerPage > 50) {
      numPerPage = 4;
    }
    const operatorID = req.session?.user?.operator_id;
    const results = await announcementsModel.getOperatorAnnouncements(
      page,
      numPerPage,
      operatorID
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};
