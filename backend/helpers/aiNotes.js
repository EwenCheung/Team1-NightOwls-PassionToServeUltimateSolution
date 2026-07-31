import fetch from "node-fetch";
import { languageName } from "./languages.js";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";

// Turns a raw video transcript into structured *teaching* notes — not a
// brief summary, but something detailed enough to actually learn from
// without rewatching the video:
//   { overview, sections: [{heading, content}], keyTerms: [{term, definition}],
//     summary, practiceTip }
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

  const prompt = `You are a patient, encouraging teacher writing detailed study notes for a beginner-level skills course video titled "${courseTitle}". These notes should teach the material well enough that someone could genuinely learn from reading them alone, without rewatching the video, not just skim a summary.

Based on the transcript below, write:
1. "overview" — 2-3 sentences introducing what this lesson covers and why it matters.
2. "sections" — 3-5 sections, each with a short clear heading and a well-explained paragraph (4-6 sentences) that actually teaches that part of the content in plain language, with a simple example where it helps understanding. Break the lesson into a logical teaching sequence, not just a transcript recap.
3. "keyTerms" — 3-6 important words or concepts from the video, each with a one-sentence plain-language definition a beginner would understand.
4. "summary" — a short closing paragraph tying the lesson together.
5. "practiceTip" — one concrete, specific thing the learner can try right now to reinforce this lesson.

Write for someone completely new to this topic. Use short sentences and everyday words, avoid jargon unless you define it. ${langInstruction}

Return JSON in exactly this shape:
{"overview": "...", "sections": [{"heading": "...", "content": "..."}], "keyTerms": [{"term": "...", "definition": "..."}], "summary": "...", "practiceTip": "..."}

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

  return {
    overview: parsed.overview || "",
    sections: Array.isArray(parsed.sections) ? parsed.sections : [],
    keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms : [],
    summary: parsed.summary || "",
    practiceTip: parsed.practiceTip || "",
  };
}
