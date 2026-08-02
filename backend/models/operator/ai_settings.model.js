import { sql } from "../../helpers/db.js";
import { HttpError } from "../../helpers/HttpError.js";
import {
  DEFAULT_SETTINGS,
  TONES,
  READING_LEVELS,
  AI_FEATURES,
  invalidateAiSettingsCache,
} from "../../helpers/aiSettings.js";

// Caps exist because every character here is billed on every AI call at every
// call site — an accidental paste of a whole policy document would be a
// recurring cost, not a one-off.
const MAX_ORG_CONTEXT = 2000;
const MAX_HOUSE_RULES = 1000;

// Reads the singleton row. Unlike helpers/aiSettings.js this is the
// *uncached* read used by the settings screen: an operator who just saved
// needs to see what they saved, not a value up to 30s stale.
export const getSettings = async () => {
  const [row] = await sql`
        SELECT s.org_context, s.house_rules, s.tone, s.beneficiary_reading_level,
               s.updated_by, s.updated_at, o.name AS updated_by_name
        FROM ai_settings s
        LEFT JOIN operators o ON o.operator_id = s.updated_by
        WHERE s.id = 1`;

  const settings = row ?? { ...DEFAULT_SETTINGS, updated_by: null, updated_at: null, updated_by_name: null };

  return { settings, features: AI_FEATURES };
};

// Trims, enforces the enums and the length caps. An empty string is stored as
// NULL rather than "": both mean "not set", and keeping one representation
// stops composePrompt having to test for two.
export function clean(patch) {
  const out = {};

  for (const [field, max] of [["org_context", MAX_ORG_CONTEXT], ["house_rules", MAX_HOUSE_RULES]]) {
    if (patch[field] === undefined) continue;
    if (patch[field] !== null && typeof patch[field] !== "string") {
      throw new HttpError(400, `${field} must be text`);
    }
    const value = patch[field] === null ? null : patch[field].trim();
    if (value && value.length > max) {
      throw new HttpError(400, `${field} is too long (max ${max} characters)`);
    }
    out[field] = value || null;
  }

  if (patch.tone !== undefined) {
    if (!TONES.includes(patch.tone)) {
      throw new HttpError(400, `tone must be one of: ${TONES.join(", ")}`);
    }
    out.tone = patch.tone;
  }

  if (patch.beneficiary_reading_level !== undefined) {
    if (!READING_LEVELS.includes(patch.beneficiary_reading_level)) {
      throw new HttpError(400, `beneficiary_reading_level must be one of: ${READING_LEVELS.join(", ")}`);
    }
    out.beneficiary_reading_level = patch.beneficiary_reading_level;
  }

  return out;
}

// Partial update: read, merge, upsert. Read-merge-write rather than a dynamic
// SET clause because this is a single row edited from a single settings screen
// by a handful of staff — a lost-update race here is not worth the machinery,
// and the merged form is far easier to read.
//
// Upsert rather than plain UPDATE so the endpoint still works if the migration
// seeded nothing (or the row was deleted); `id = 1` is enforced by CHECK.
export const updateSettings = async (operatorID, patch) => {
  const changes = clean(patch ?? {});
  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, "No valid fields to update");
  }

  const [existing] = await sql`
        SELECT org_context, house_rules, tone, beneficiary_reading_level
        FROM ai_settings WHERE id = 1`;

  const merged = { ...DEFAULT_SETTINGS, ...(existing ?? {}), ...changes };

  const [row] = await sql`
        INSERT INTO ai_settings
            (id, org_context, house_rules, tone, beneficiary_reading_level, updated_by, updated_at)
        VALUES (1, ${merged.org_context}, ${merged.house_rules}, ${merged.tone},
                ${merged.beneficiary_reading_level}, ${operatorID ?? null}, NOW())
        ON CONFLICT (id) DO UPDATE SET
            org_context               = EXCLUDED.org_context,
            house_rules               = EXCLUDED.house_rules,
            tone                      = EXCLUDED.tone,
            beneficiary_reading_level = EXCLUDED.beneficiary_reading_level,
            updated_by                = EXCLUDED.updated_by,
            updated_at                = NOW()
        RETURNING *`;

  // This process's cached copy is now wrong. Other instances fall out of date
  // within the 30s TTL — see the note in helpers/aiSettings.js.
  invalidateAiSettingsCache();

  return row;
};
