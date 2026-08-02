// The task body and output contract for the "rewrite this event description"
// AI feature, extracted so the settings screen's preview runs the SAME prompt
// the real button runs.
//
// Preview exists to answer "what will this setting do?", so a preview built
// from its own approximation of the prompt would be worse than no preview —
// it would be confidently wrong. Sharing one builder is what keeps them honest.
//
// Note what is NOT here: the organisation description, the tone and the
// reading level. Those come from ai_settings via composePrompt/buildPrompt.

// Kept deliberately free of tone words. The first version of this said
// "genuinely exciting", "warm invitation" and "eager to come" — and because
// the contract is composed LAST and can't be overridden by settings, a tone
// word sitting in it silently beat the operator's Tone setting. Choosing
// "formal" produced enthusiastic marketing copy anyway.
//
// So: this describes the JOB (rewrite without inventing facts, get the reader
// to decide to come) and the FORMAT. How it sounds is the settings' business.
export function buildEventRewriteTask({ title, description, category }) {
  return `You are helping a nonprofit event organiser turn a rough event description into one that makes people want to join.
${title ? `\nEvent title: "${title}"` : ""}${category ? `\nCategory: ${category}` : ""}
Rough description written by the organiser:
"${description}"

Where it's true and relevant, reassure that no experience is needed and mention if it's free — don't invent this if the rough description doesn't support it. Keep every concrete fact from the original (day, time, what it is, who it's for) — don't invent new facts. The goal is that someone reading it decides to come.`;
}

export const EVENT_REWRITE_CONTRACT = `Write it as three short flowing paragraphs (1-2 sentences each), covering in order: (1) what the event is and the hook that makes it appealing, (2) what the reader will personally gain from joining, (3) an invitation to come. Do NOT print labels like "Summary:" or "What You'll Gain:" — write it as natural prose, not a labeled list. Plain text only, no markdown, no bullets, no quotes around the output.`;

// A fixed, realistic sample so the preview is comparable between edits: change
// a setting, press Preview again, and the only thing that differs is the
// setting. A random or user-supplied event would confound the comparison.
export const PREVIEW_SAMPLE_EVENT = {
  title: "Zumba at Kranji",
  description: "zumba session at kranji dorm this sunday 3pm, free, all welcome, no experience needed",
  category: "wellness",
};
