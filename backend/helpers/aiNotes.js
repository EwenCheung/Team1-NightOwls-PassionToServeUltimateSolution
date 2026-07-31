import fetch from "node-fetch";
import { languageName } from "./languages.js";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";

// Turns a raw video transcript into structured *teaching* notes — not a
// brief summary, but something detailed enough to actually learn from
// without rewatching the video:
//   { overview, sections: [{heading, points: [...]}],
//     keyTerms: [{term, definition}], summary, practiceTip }
//
// Sections are bullet points rather than paragraphs: the audience is
// often reading in a second language on a phone, where dense prose is
// hard going. Short lines scan far better.
// Optionally written directly in a target language (see helpers/languages.js).
// Throws a clear error (never crashes the process) if:
//  - no OPENAI_API_KEY is configured, or
//  - the provider call itself fails.
// Callers (courseNotes.model.js) catch this and record status='failed'
// so the rest of the course page keeps working regardless.
export async function generateNotesFromTranscript(transcriptText, courseTitle, lang = "en") {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("AI notes generation is not configured (missing OPENAI_API_KEY).");
  }

  const langInstruction =
    lang !== "en"
      ? `Write everything in ${languageName(lang)}, not English.`
      : "Write everything in English.";

  const prompt = `You are a patient, encouraging teacher writing study notes for a beginner-level skills course video titled "${courseTitle}". These notes should teach the material well enough that someone could genuinely learn from reading them alone, without rewatching the video.

Write in SHORT BULLET POINTS, not paragraphs. The reader is often on a phone and may be reading in their second language, so dense blocks of text are hard to follow.

Based on the transcript below, write:
1. "overview" — one or two short sentences on what this lesson covers.
2. "sections" — 3-5 sections. Each has a short clear heading and 3-5 bullet points. Every bullet must be a complete, self-contained instruction or fact of at most 20 words. Break the lesson into a logical teaching sequence, not just a transcript recap. Where a step has an order, make each step its own bullet.
3. "keyTerms" — 3-6 important words or concepts, each with a one-sentence plain-language definition a beginner would understand.
4. "summary" — 2-3 short bullet-style sentences tying the lesson together.
5. "practiceTip" — one concrete, specific thing the learner can try right now.

Use short sentences and everyday words. Avoid jargon unless you define it. Never write a bullet longer than 20 words. ${langInstruction}

Return JSON in exactly this shape:
{"overview": "...", "sections": [{"heading": "...", "points": ["...", "..."]}], "keyTerms": [{"term": "...", "definition": "..."}], "summary": "...", "practiceTip": "..."}

Transcript:
"""
${transcriptText.slice(0, 12000)}
"""`;

  const res = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: "You return only valid JSON, no other text, no markdown fences." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      max_tokens: 1600,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`AI provider error (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content?.trim();
  if (!raw) throw new Error("AI provider returned an empty response.");

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Model didn't return clean JSON — still surface something useful
    // rather than failing the whole request.
    parsed = { overview: raw, sections: [], keyTerms: [], summary: "", practiceTip: "" };
  }

  // Normalise sections to { heading, points[] }. If the model returns a
  // prose `content` string instead (older shape / occasional drift), split
  // it into sentences so the UI always has bullets to render.
  const sections = (Array.isArray(parsed.sections) ? parsed.sections : []).map((s) => {
    if (Array.isArray(s?.points) && s.points.length > 0) {
      return { heading: s.heading || "", points: s.points };
    }
    const prose = typeof s?.content === "string" ? s.content : "";
    const points = prose
      .split(/(?<=[.!?])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    return { heading: s?.heading || "", points };
  });

  return {
    overview: parsed.overview || "",
    sections,
    keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms : [],
    summary: parsed.summary || "",
    practiceTip: parsed.practiceTip || "",
  };
}
