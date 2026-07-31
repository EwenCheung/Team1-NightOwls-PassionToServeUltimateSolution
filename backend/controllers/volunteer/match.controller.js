import OpenAI from "openai";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export const getMatchedOpportunities = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;

    const [volunteer] = await sql`
      SELECT skills, languages, availability
      FROM volunteers
      WHERE volunteer_id = ${volunteer_id}
    `;

    if (!volunteer) {
      return res.status(404).json({ error: "Volunteer profile not found" });
    }

    const hasProfile =
      volunteer.skills?.length > 0 || volunteer.languages?.length > 0;

    const events = await sql`
      SELECT
        e.*,
        o.name  AS operator_name,
        o.email AS operator_email,
        va.status        AS my_status,
        va.role          AS my_role,
        va.assignment_id AS my_assignment_id
      FROM events e
      JOIN operators o ON o.operator_id = e.operator_id
      LEFT JOIN volunteer_assignments va
        ON va.event_id = e.event_id AND va.volunteer_id = ${volunteer_id}
      WHERE e.max_volunteers > 0
        AND e.end_ts > NOW()
      ORDER BY e.start_ts ASC
    `;

    if (!hasProfile) {
      return res.json({ profileIncomplete: true, events });
    }

    const eventList = events
      .map(
        (e) =>
          `[${e.event_id}] "${e.title}"\n${e.description?.slice(0, 400) ?? ""}`
      )
      .join("\n\n");

    const prompt = `You are matching a volunteer to events run by a nonprofit for migrant workers in Singapore.

Volunteer profile:
- Skills: ${volunteer.skills?.join(", ") || "none listed"}
- Languages: ${volunteer.languages?.join(", ") || "none listed"}
- Availability: ${JSON.stringify(volunteer.availability) || "not specified"}

Events (id + title + description excerpt):
${eventList}

For each event, return a JSON array (no markdown, raw JSON only) with objects: { "event_id": <number>, "score": <0-100>, "reason": "<one short sentence explaining the match>" }.
Score 80-100 = strong match, 50-79 = partial match, 0-49 = low match.
Base the score on how well the volunteer's skills and languages align with what the event description asks for.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    });

    let scores = [];
    try {
      scores = JSON.parse(completion.choices[0].message.content);
    } catch {
      return res.status(500).json({ error: "Failed to parse AI response" });
    }

    const scoreMap = Object.fromEntries(
      scores.map((s) => [s.event_id, { score: s.score, reason: s.reason }])
    );

    const enriched = events.map((e) => ({
      ...e,
      match_score: scoreMap[e.event_id]?.score ?? null,
      match_reason: scoreMap[e.event_id]?.reason ?? null,
    }));

    return res.json({ profileIncomplete: false, events: enriched });
  } catch (e) {
    console.error("Match error:", e);
    return res.status(500).json({ error: e.message });
  }
};
