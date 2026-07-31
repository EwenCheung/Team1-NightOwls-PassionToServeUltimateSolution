import fetch from "node-fetch";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const TIMEOUT_MS = 6000;

// Generates a one-line "why this volunteer fits" explanation for the top-ranked
// match. Best-effort only: returns null on any failure (no key, network error,
// timeout, bad response) so callers can render without it rather than fail the request.
export async function getMatchBlurb({ volunteer, event }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const prompt = `Volunteer profile:
- Skills: ${(volunteer.skills || []).join(", ") || "none listed"}
- Languages: ${(volunteer.languages || []).join(", ") || "none listed"}

Event: "${event.title}"
- Skills needed: ${(event.skills_needed || []).join(", ") || "none specified"}
- Languages needed: ${(event.languages_needed || []).join(", ") || "none specified"}
- Match score: ${event.match_score ?? "?"}%

In one short sentence (under 20 words), tell the event organiser why this volunteer is a good fit. Be specific and concrete, no filler.`;

    const res = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 60,
        temperature: 0.4,
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
