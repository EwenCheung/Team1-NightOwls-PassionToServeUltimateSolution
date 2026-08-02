import fetch from "node-fetch";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

// Vision-capable. Same family as the text-only calls elsewhere in the app
// (aiNotes.js, aiQuiz.js), so there's one provider and one key to manage.
export const MODEL = "gpt-4o-mini";

// Cap on how many photos go into a single request. Each image is a real
// chunk of tokens, and past roughly this many the model starts summarising
// the set rather than describing the event.
const MAX_PHOTOS = 8;

export function getEventTiming(event = {}, now = new Date()) {
  const start = event?.start_ts ? new Date(event.start_ts) : null;
  const end = event?.end_ts ? new Date(event.end_ts) : null;
  if (end && end < now) return "completed";
  if (start && start > now) return "upcoming";
  return "in progress";
}

// Turns a set of event photos into a drafted public recap post:
//   { title, intro, body: [{heading, paragraphs: [...]}], closing }
//
// The caller (models/operator/eventBlog.model.js) is responsible for only
// ever passing photos that are consented and not operator-excluded. This
// function does not re-check that, but it is the last place it would be
// cheap to, so the contract is stated loudly here:
//
//   PRECONDITION: every URL in `photos` has consent_ok = true.
//
// For this MVP, an unavailable AI provider falls back to a clearly marked,
// event-detail-based demo recap. That keeps the workflow demonstrable without
// pretending the fallback analysed the images.
export async function generateBlogFromPhotos(event, photos = [], options = {}) {
  const apiKey = process.env.OPENAI_API_KEY;
  const usable = photos.filter((p) => p?.url).slice(0, MAX_PHOTOS);
  const operatorInstructions = typeof options?.instructions === "string"
    ? options.instructions.trim().slice(0, 1000)
    : "";
  const currentDraft = options?.currentDraft && typeof options.currentDraft === "object"
    ? JSON.stringify(options.currentDraft).slice(0, 6000)
    : "";
  if (usable.length === 0) {
    throw new Error(
      "No usable photos for this event. Photos must be uploaded and have photo consent before a recap can be written."
    );
  }

  const when = event?.start_ts
    ? new Date(event.start_ts).toLocaleDateString("en-SG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "a recent date";

  const captions = usable
    .map((p, i) => (p.caption ? `Reflection ${i + 1}: ${p.caption}` : null))
    .filter(Boolean)
    .join("\n");

  const tags = Array.isArray(event?.interest_tags) ? event.interest_tags.join(", ") : "";
  const timing = getEventTiming(event);

  // The constraints below are not stylistic preferences. The subjects are
  // migrant workers and this text is published on an open page, so the
  // model is told explicitly not to identify anyone or infer anything about
  // them, and not to invent facts a photo cannot show.
  const prompt = `You are drafting a short, warm event story for a community organisation's public website. The operator will review and edit this private draft before deciding whether to publish it.

EVENT DETAILS
Title: ${event?.title || "Community event"}
Date: ${when}
Event timing: ${timing}
Location: ${event?.location || "Singapore"}
${tags ? `Activity type: ${tags}` : ""}
${event?.description ? `Event description: ${event.description}` : ""}
${captions ? `\nOptional first-person reflections supplied with the photos:\n${captions}` : ""}
${operatorInstructions ? `\nOPERATOR'S EDITING SUGGESTION\n${operatorInstructions}` : ""}
${currentDraft ? `\nCURRENT HUMAN-EDITABLE DRAFT\nRevise this draft rather than ignoring it:\n${currentDraft}` : ""}

You are also given ${usable.length} submitted photo${usable.length === 1 ? "" : "s"} connected to the event. Write only about what is actually visible in them. Match the tense to the event timing: do not claim an upcoming or in-progress event has already finished.

HARD RULES — these matter more than style:
- NEVER name, describe or single out an identifiable individual. No "a young man in a blue shirt", no ages, no physical descriptions.
- NEVER guess or mention anyone's nationality, ethnicity, religion, employer, or immigration status.
- NEVER invent numbers, quotes, names or outcomes. If a photo does not show it, do not write it. No "over 50 people attended" unless that is in the event details.
- A reflection is evidence of what its writer felt; it is not evidence that everyone felt the same way. Paraphrase it anonymously and never turn it into a direct quote.
- Do NOT use the word "beneficiary", "underprivileged", "less fortunate", or "helping the needy". Write about participants and guests as people who came along, not as recipients of charity.
- Write in plain, everyday English. Short sentences. No corporate or fundraising jargon.
- Follow the operator's editing suggestion when it does not conflict with these hard rules.

STYLE
- Warm and specific, not gushing. Describe what happened.
- Around 250-350 words in total.

Return JSON in exactly this shape:
{
  "title": "a short, inviting headline, at most 90 characters",
  "intro": "one short opening paragraph setting the scene",
  "body": [
    { "heading": "short section heading", "paragraphs": ["...", "..."] }
  ],
  "closing": "one short paragraph inviting the reader to join the next event"
}

Use 2 or 3 sections in "body".`;

  const content = [
    { type: "text", text: prompt },
    // detail: "low" keeps cost and latency sane. These are recap photos, not
    // documents — the model does not need to read fine print in them.
    ...usable.map((p) => ({
      type: "image_url",
      image_url: { url: p.url, detail: "low" },
    })),
  ];

  if (!apiKey) return buildDemoBlog(event, usable.length);

  try {
    const res = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You return only valid JSON, no other text, no markdown fences. You never identify individuals in photographs and never state facts you cannot see.",
          },
          { role: "user", content },
        ],
        response_format: { type: "json_object" },
        max_tokens: 1200,
      }),
    });

    if (!res.ok) throw new Error(`AI provider returned ${res.status}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content?.trim();
    if (!raw) throw new Error("AI provider returned an empty response");

    return {
      ...normaliseDraft(JSON.parse(raw), event, usable.length),
      generationMode: "ai",
    };
  } catch {
    return buildDemoBlog(event, usable.length);
  }
}

export function buildDemoBlog(event = {}, photoCount = 0) {
  const eventTitle = event.title || "Community event";
  const location = event.location || "the community";
  const timing = getEventTiming(event);
  const activity = event.description
    ? String(event.description).trim().slice(0, 300)
    : "People came together to take part, connect and create shared memories.";
  const intro = timing === "completed"
    ? `${eventTitle} brought participants and volunteers together at ${location}.`
    : timing === "upcoming"
      ? `${eventTitle} is coming up at ${location}, with participants and volunteers getting ready to take part.`
      : `${eventTitle} is bringing participants and volunteers together at ${location}.`;
  const photoSummary = timing === "completed"
    ? `${photoCount} ${photoCount === 1 ? "photo was" : "photos were"} shared by people connected to the event, helping preserve moments from the day.`
    : timing === "upcoming"
      ? `${photoCount} ${photoCount === 1 ? "photo has" : "photos have"} been shared while people prepare for the event.`
      : `${photoCount} ${photoCount === 1 ? "photo has" : "photos have"} been shared as the event takes place.`;

  return {
    title: `${eventTitle}: moments worth sharing`.slice(0, 120),
    intro,
    body: [
      {
        heading: timing === "completed" ? "A day together" : "The event story",
        paragraphs: [activity],
      },
      {
        heading: "Memories from the event",
        paragraphs: [photoSummary],
      },
    ],
    closing: timing === "completed"
      ? "We look forward to welcoming participants and volunteers to another event soon."
      : "Follow the event page for the latest details and future ways to take part.",
    photoCount,
    generationMode: "demo",
  };
}

// Coerces whatever the model returned into the exact shape the database
// column and the UI expect. Kept exported so it can be unit-tested without
// making a network call — the drift cases (a bare string section, a missing
// paragraphs array) are the realistic failure mode, not a total outage.
export function normaliseDraft(parsed, event = {}, photoCount = 0) {
  const body = (Array.isArray(parsed?.body) ? parsed.body : [])
    .map((section) => {
      if (typeof section === "string") {
        return { heading: "", paragraphs: [section] };
      }
      const paragraphs = Array.isArray(section?.paragraphs)
        ? section.paragraphs.filter((p) => typeof p === "string" && p.trim())
        : typeof section?.content === "string" && section.content.trim()
          ? [section.content.trim()]
          : [];
      return { heading: String(section?.heading || "").trim(), paragraphs };
    })
    .filter((s) => s.paragraphs.length > 0);

  // title is VARCHAR(120) in the schema. Truncate rather than let the
  // insert throw on a model that ignored the character limit.
  const rawTitle = String(parsed?.title || "").trim() || `${event?.title || "Our recent event"}`;
  const title = rawTitle.length > 120 ? rawTitle.slice(0, 117).trimEnd() + "…" : rawTitle;

  return {
    title,
    intro: String(parsed?.intro || "").trim(),
    body,
    closing: String(parsed?.closing || "").trim(),
    photoCount,
  };
}
