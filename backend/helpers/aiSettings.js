import { sql } from "./db.js";

// Reads the organisation's AI "voice" settings and composes them into prompts.
//
// The prompts themselves are NOT here and never will be — they stay in the
// call sites, in code, under version control and code review. What lives here
// is the thin override layer a nonprofit staff member can edit without a
// developer: who the organisation is, its house rules, its tone, and how
// simply to write for beneficiaries.
//
// See docs/feature/ai-config-settings/PLAN.md for why this is a database table
// rather than a config file (short version: after the hackathon, Passion to
// Serve has no one who can edit a file and redeploy).

export const DEFAULT_MODEL = "gpt-4o-mini";

// Hardcoded registry rather than a table: the set of AI features changes only
// when code changes, so a table would be a second thing to keep in sync.
//
// `audience` is the load-bearing field in Phase 1 — it decides whether the
// beneficiary reading-level instruction applies. Staff-facing output is never
// simplified: staff aren't the constrained readers, and a simplified Kanban
// board is just a worse board.
export const AI_FEATURES = [
  {
    key: "event_tasks",
    label: "Event task generation",
    audience: "staff",
    description: "Drafts the Kanban checklist when an operator presses Generate tasks with AI.",
  },
  {
    key: "event_rewrite",
    label: "Event description rewrite",
    audience: "beneficiary",
    description: "Turns a rough event description into one that makes people want to join.",
  },
  {
    key: "event_autofill",
    label: "Event field autofill",
    audience: "staff",
    description: "Suggests title, category, tags and skills needed from an event description.",
  },
  {
    key: "event_form_questions",
    label: "Sign-up form questions",
    audience: "beneficiary",
    description: "Suggests custom questions for an event's sign-up form.",
  },
  {
    key: "announcement_rewrite",
    label: "Announcement rewrite",
    audience: "beneficiary",
    description: "Rewrites a rough announcement into a clear, warm one.",
  },
  {
    key: "announcement_autofill",
    label: "Announcement field autofill",
    audience: "staff",
    description: "Suggests title, audience and type from an announcement body.",
  },
];

const FEATURE_BY_KEY = Object.fromEntries(AI_FEATURES.map((f) => [f.key, f]));

export const isValidFeature = (key) => Object.hasOwn(FEATURE_BY_KEY, key);

export const TONES = ["warm", "neutral", "formal"];
export const READING_LEVELS = ["simple", "standard"];

// Kept identical to the seed in migration_ai_settings.sql. These are what the
// app falls back to if the table is missing or unreachable, so the two must
// agree or behaviour would silently differ between a migrated and an
// un-migrated database.
export const DEFAULT_SETTINGS = {
  org_context:
    "Passion to Serve is a nonprofit in Singapore that runs events with and for its community " +
    "- the workers who help build and care for this city. We run three kinds of programme: " +
    "distribution of pre-loved items, wellness sessions (yoga, zumba, meditation), and " +
    "skill-enhancement courses (computer literacy, language literacy, financial literacy). " +
    // Describes the people served by what they do, not by what they lack. The
    // earlier wording ("runs events for migrant workers ... our beneficiaries
    // are migrant workers") fed a deficit framing into every AI call site.
    // "Reading in their second or third language" is kept deliberately: that
    // is the part that makes the model write plainly, and it is a fact about
    // the reading, not a label for the reader.
    "Many community members are reading in their second or third language. " +
    // Deliberately says nothing about how to write. Voice belongs to the Tone
    // and reading-level controls — an earlier version of this ended with "we
    // are warm and practical", which quietly overrode an operator who chose
    // the formal tone and made that control look broken.
    "Our volunteers join for a certificate, a school requirement, or personal interest.",
  house_rules: null,
  tone: "warm",
  beneficiary_reading_level: "simple",
};

// Phrased as concrete do/don't instructions rather than adjectives. "Write in
// a formal tone" alone was too weak to survive a task body whose job is to
// make an event sound appealing — the model produced enthusiastic marketing
// copy regardless, which made the Tone control look decorative.
const TONE_INSTRUCTION = {
  warm:
    "Write in a warm, friendly, encouraging tone — like a person inviting a friend, not a brochure. " +
    "Exclamation marks and contractions are welcome.",
  neutral:
    "Write in a clear, neutral, matter-of-fact tone. State what is happening without selling it. " +
    "Do not use exclamation marks or promotional adjectives.",
  formal:
    "Write in a professional, formal tone suitable for official communications. " +
    "Do not use exclamation marks, contractions, slang, or promotional adjectives such as " +
    "'exciting', 'amazing' or 'invigorating'. Do not address the reader as 'let's'.",
};

const READING_LEVEL_INSTRUCTION = {
  // Phrased as a fact about the reading situation, not a deficit in the
  // reader — matches how helpers/aiNotes.js already words this. It is also
  // simply more accurate: most beneficiaries are multilingual, English just
  // isn't their first language. This text is visible to operators in the
  // settings screen's prompt disclosure, so the wording is user-facing.
  simple:
    "Many readers are reading in their second or third language. Use simple, common words and " +
    "short sentences. Avoid idioms, figures of speech and jargon.",
  standard: "",
};

// 30s TTL rather than a pure write-bust: Netlify may run more than one backend
// instance, and an instance that didn't serve the write would otherwise hold a
// stale cache indefinitely. A settings change taking up to half a minute to
// propagate is fine; an inconsistent AI voice across instances for hours isn't.
const CACHE_TTL_MS = 30_000;
const WARN_THROTTLE_MS = 60_000;

let cached = null;
let cachedAt = 0;
let lastWarnAt = 0;

export function invalidateAiSettingsCache() {
  cached = null;
  cachedAt = 0;
}

// Never throws. A settings table that's missing, unreachable or mid-migration
// must not be able to take down task generation — this is a preference layer,
// not a dependency. Warnings are throttled so a sustained outage doesn't flood
// the logs on every AI call.
export async function getAiSettings() {
  const now = Date.now();
  if (cached && now - cachedAt < CACHE_TTL_MS) return cached;

  try {
    const [row] = await sql`
          SELECT org_context, house_rules, tone, beneficiary_reading_level, updated_by, updated_at
          FROM ai_settings
          WHERE id = 1`;

    cached = row ? { ...DEFAULT_SETTINGS, ...stripNulls(row) } : { ...DEFAULT_SETTINGS };
    cachedAt = now;
    return cached;
  } catch (e) {
    if (now - lastWarnAt > WARN_THROTTLE_MS) {
      lastWarnAt = now;
      console.warn("[aiSettings] falling back to built-in defaults:", e.message);
    }
    return { ...DEFAULT_SETTINGS };
  }
}

// A NULL column means "not set", which should fall through to the default
// rather than blanking it. An empty string is treated the same way: clearing a
// textarea in the UI shouldn't be a way to silently drop the org description.
function stripNulls(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (v !== null && v !== undefined && String(v).trim() !== "") out[k] = v;
  }
  return out;
}

/**
 * Assembles a full prompt from the organisation's settings plus the caller's
 * own prompt body.
 *
 * Block order is the safety mechanism. Later instructions win with these
 * models, so operator-authored text sits BEFORE the output contract and can
 * shape the writing without being able to break the JSON the caller parses.
 * The contract is never reachable from settings.
 *
 * @param {string} featureKey  a key from AI_FEATURES
 * @param {object} opts
 * @param {string} opts.task      the caller's prompt body; all data interpolation lives here
 * @param {string} [opts.contract] the caller's output-format requirement — always placed last
 */
export async function composePrompt(featureKey, { task, contract = "" }) {
  return buildPrompt(await getAiSettings(), featureKey, { task, contract });
}

/**
 * The pure half of composePrompt: same assembly, but against settings handed
 * in rather than read from the database.
 *
 * This exists for the settings screen's preview, which has to show what the
 * operator's UNSAVED edits would produce. Preview that rendered the saved row
 * would show the one thing the operator isn't asking about.
 */
export function buildPrompt(settings, featureKey, { task, contract = "" }) {
  const feature = FEATURE_BY_KEY[featureKey];

  const blocks = [];

  if (settings.org_context?.trim()) {
    blocks.push(`About the organisation you are writing for:\n${settings.org_context.trim()}`);
  }

  const voice = [TONE_INSTRUCTION[settings.tone] ?? TONE_INSTRUCTION.warm];
  if (feature?.audience === "beneficiary") {
    const level = READING_LEVEL_INSTRUCTION[settings.beneficiary_reading_level];
    if (level) voice.push(level);
  }
  blocks.push(voice.filter(Boolean).join(" "));

  if (settings.house_rules?.trim()) {
    blocks.push(
      "House rules from the organisation — follow these unless they conflict with the " +
        `required output format below:\n${settings.house_rules.trim()}`
    );
  }

  blocks.push(task.trim());

  if (contract.trim()) blocks.push(contract.trim());

  return blocks.filter(Boolean).join("\n\n");
}
