import fetch from "node-fetch";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";

// Turns a raw video transcript into a short multiple-choice quiz:
// [{ question, options: [4 strings], correctIndex }, ...]
// Same fail-gracefully contract as aiNotes.js — throws a clear error,
// never crashes the process.
export async function generateQuizFromTranscript(transcriptText, courseTitle) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Quiz generation is not configured (missing OPENAI_API_KEY).");
  }

  const prompt = `You are writing a short comprehension quiz for a beginner-level skills course video titled "${courseTitle}". Based on the transcript below, write exactly 3 multiple-choice questions that check whether a learner actually understood the key ideas (not obscure trivia).

Each question must have exactly 4 options, with exactly one correct answer.

Return JSON in exactly this shape:
{"questions": [{"question": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0}]}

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
      max_tokens: 700,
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
    throw new Error("AI provider returned malformed quiz data.");
  }

  const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const valid = questions.filter(
    (q) =>
      q &&
      typeof q.question === "string" &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      Number.isInteger(q.correctIndex) &&
      q.correctIndex >= 0 &&
      q.correctIndex < 4
  );

  if (valid.length === 0) throw new Error("AI provider returned no usable quiz questions.");

  return valid;
}
