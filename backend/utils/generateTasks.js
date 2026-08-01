import fetch from "node-fetch";
import { composePrompt, DEFAULT_MODEL } from "../helpers/aiSettings.js";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const TIMEOUT_MS = 15000;
const MAX_TASKS = 10;

// Real Passion to Serve workflows, taken from the org's own "Event Use Cases /
// Avenues for Automation" doc — Planning / Execution / Post-execution, with
// the actual stakeholders and channels (WhatsApp/email/notice boards/social
// media/giving.sg) they use today. This is what makes generated tasks match
// how the NGO actually runs an event instead of a generic Trello checklist.
const PLAYBOOKS = {
  distribution: {
    label: "Distribution of pre-loved items",
    reference: `Planning:
- Initiate team discussion on holding the event (WhatsApp)
- Identify contacts of supporting organisations e.g. condo management, businesses (email + WhatsApp)
- Establish collection venue and schedule with each supporting entity (email)
- Coordinate collection schedule with the transport company (email + WhatsApp)
- Arrange a warehouse to hold collected items (email + WhatsApp)
- Notify migrant worker beneficiaries (WhatsApp, email, notice boards) and post updates (WhatsApp, Facebook, LinkedIn)
- Open volunteer registration (giving.sg, email, WhatsApp)
Execution:
- Sort the collected items
- Manage item distribution
- Capture memories (photos)
- Clean up the venue
Post-execution:
- Coordinate volunteer certificates (email) and acknowledgements (WhatsApp)
- Post social media recap with captured memories (WhatsApp, Facebook, LinkedIn)`,
  },
  wellness: {
    label: "Wellness (yoga / zumba / meditation)",
    reference: `Planning:
- Initiate team discussion on holding the event (WhatsApp)
- Book the venue (email)
- Notify migrant worker beneficiaries (WhatsApp, email, notice boards)
- Engage a yoga/zumba/meditation teacher volunteer (email + WhatsApp)
Execution:
- Set up the audio system
- Capture memories (photos)
- Distribute food post-session
Post-execution:
- Send volunteer acknowledgements (WhatsApp, email)
- Post social media recap with captured memories (WhatsApp, Facebook, LinkedIn)`,
  },
  skill_enhancement: {
    label: "Skill Enhancement (computer / language / financial literacy)",
    reference: `Planning:
- Initiate team discussion on holding the event (WhatsApp)
- Coordinate a venue with the right infrastructure — computer labs for computer literacy, classroom seating for language/financial literacy (email + WhatsApp)
- Notify migrant worker beneficiaries (WhatsApp, email, notice boards) and post updates (WhatsApp, Facebook, LinkedIn)
- Coordinate with the course administrator/instructor (email + WhatsApp)
- Open volunteer registration (giving.sg, email, WhatsApp)
Execution:
- Set up infrastructure (computer labs / seating)
- Capture memories (photos)
- Wrap up the venue
Post-execution:
- Coordinate volunteer certificates (email) and acknowledgements (WhatsApp)
- Post social media recap with captured memories (WhatsApp, Facebook, LinkedIn)`,
  },
};

// Drafts a starter logistics task list for an event. Unlike matchBlurb.js
// this is a direct user action (operator clicked "Generate"), not best-effort
// background enrichment, so failures throw instead of returning null — the
// caller needs to tell the operator it didn't work, not fail silently.
//
// existingTitles is what's already on the board. Passing it in is what makes a
// second "Generate" top the list up instead of restating it; the caller still
// filters exact repeats afterwards, since a prompt instruction is a nudge and
// not a guarantee.
export async function generateTasks({ title, description, category, existingTitles = [] }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const err = new Error("AI task generation isn't configured (no OPENAI_API_KEY)");
    err.status = 503;
    throw err;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const playbook = PLAYBOOKS[category];

    // The playbook is the org's generic workflow for a whole category, so on
    // its own it produces the same checklist for every event in that category.
    // The title/description are the only things that say what this event
    // actually is, so the model gets told explicitly to mine them — otherwise
    // a Figma workshop and a resume workshop generate identical task lists.
    const specificity = `Ground the list in THIS event, not just its category. Mine the title and description for concrete nouns — tools, software, topics, equipment, partner organisations — and let them drive real tasks (e.g. a Figma workshop needs Figma accounts set up beforehand and laptops with it installed/tested; a cooking session needs ingredients bought and kitchen access booked). At least two or three tasks should be ones that would NOT show up for a different event in the same category.`;

    // Repeats are filtered server-side regardless, but a model that knows
    // what's already there returns genuinely complementary tasks instead of
    // ten near-duplicates that all get thrown away — the difference between a
    // useful second press and a wasted one.
    const alreadyCovered = existingTitles.length
      ? `\nThese tasks are ALREADY on this event's board:\n${existingTitles.map((t) => `- ${t}`).join("\n")}\n\nDo not repeat any of them, and do not reword them into near-duplicates. Only add work that genuinely isn't covered yet — gaps in the workflow, or specifics this event needs that the list above misses. If the board already covers the event well, it is correct to return only one or two tasks, or an empty array [].\n`
      : "";

    // The output contract is kept separate from the task body and handed to
    // composePrompt last, so that operator-authored house rules land before it
    // and can shape wording without being able to break the JSON parsed below.
    const CONTRACT = `Respond with ONLY a JSON array, no markdown, no commentary: [{"title": "...", "role": "...", "description": "..."}, ...]`;

    // Who Passion to Serve is no longer appears here — composePrompt supplies
    // the organisation description from ai_settings, so the NGO can correct it
    // themselves instead of it being five copy-pasted strings in the backend.
    const task = playbook
      ? `Event: "${title}" (category: ${playbook.label})
Description: ${description || "(none given)"}
${alreadyCovered}

The organisation runs "${playbook.label}" events with this real workflow — use it as the basis for the checklist, adapting task wording to this specific event's details, but keep it in Planning → Execution → Post-execution order and keep the concrete stakeholders/channels it mentions:

${playbook.reference}

Turn this into a checklist of up to ${MAX_TASKS} concrete tasks in that order. ${specificity} For each task give:
- title: a short, specific action (e.g. "Coordinate collection schedule with transport company")
- role: a 1-3 word category tag for who'd handle it (e.g. "Transport", "Warehouse", "Registration", "Social Media", "Venue") — reuse the same tag across tasks needing the same kind of person
- description: one sentence of concrete detail, mentioning the channel (WhatsApp/email/notice board/social media/giving.sg) where the playbook specifies one`
      : `Event: "${title}"
Description: ${description || "(none given)"}
${alreadyCovered}

Draft a starter checklist of up to ${MAX_TASKS} concrete practical tasks an event organiser would need to do to prepare and run this event. ${specificity} For each task give:
- title: a short, specific action (e.g. "Book venue", "Confirm catering headcount")
- role: a 1-3 word category tag for who'd handle it (e.g. "Logistics", "Catering", "Photography", "Registration") — reuse the same tag across tasks that need the same kind of person
- description: one sentence of concrete detail, or an empty string if the title is already self-explanatory`;

    const prompt = await composePrompt("event_tasks", { task, contract: CONTRACT });

    const res = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 800,
        temperature: 0.5,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const err = new Error(`AI task generation failed (OpenAI returned ${res.status})`);
      err.status = 502;
      throw err;
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim() ?? "";
    const jsonText = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      const err = new Error("AI task generation returned an unexpected format");
      err.status = 502;
      throw err;
    }

    if (!Array.isArray(parsed)) {
      const err = new Error("AI task generation returned an unexpected format");
      err.status = 502;
      throw err;
    }

    return parsed
      .filter((t) => t && typeof t.title === "string" && t.title.trim())
      .slice(0, MAX_TASKS)
      .map((t) => ({
        title: t.title.trim(),
        role: typeof t.role === "string" && t.role.trim() ? t.role.trim() : null,
        description: typeof t.description === "string" && t.description.trim() ? t.description.trim() : null,
      }));
  } catch (e) {
    if (e.name === "AbortError") {
      const err = new Error("AI task generation timed out");
      err.status = 504;
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}
