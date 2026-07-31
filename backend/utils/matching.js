// Shared AI role-match scoring, used by both the Volunteer opportunities list
// (backend/models/volunteer/opportunities.model.js) and the Operator Kanban
// "In charge" assignment endpoint (backend/models/operator/volunteer_assignments.model.js).

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function eventSlotKey(start_ts) {
  if (!start_ts) return null;
  const d = new Date(start_ts);
  if (Number.isNaN(d.getTime())) return null;
  const hour = d.getHours();
  const period = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return `${DAY_KEYS[d.getDay()]}_${period}`;
}

function splitMatch(needed, have) {
  const haveLower = new Set((have || []).map((s) => String(s).toLowerCase().trim()));
  const matched = (needed || []).filter((s) => haveLower.has(String(s).toLowerCase().trim()));
  const missing = (needed || []).filter((s) => !haveLower.has(String(s).toLowerCase().trim()));
  return { matched, missing, score: needed && needed.length ? matched.length / needed.length : 1 };
}

// Full breakdown behind the match score, so the UI can explain *why* a
// volunteer got a given number instead of showing an opaque percentage.
// If the operator hasn't set skills/languages needed on the event at all,
// `hasRequirements` is false — the score is only availability-derived filler
// in that case, and the UI should say so rather than imply real precision.
export function computeMatchBreakdown(volunteer, event) {
  const skills = splitMatch(event.skills_needed, volunteer.skills);
  const languages = splitMatch(event.languages_needed, volunteer.languages);
  const hasRequirements = (event.skills_needed?.length ?? 0) > 0 || (event.languages_needed?.length ?? 0) > 0;

  const slotKey = eventSlotKey(event.start_ts);
  const availability = volunteer.availability || {};
  const availabilityKnown = Object.keys(availability).length > 0;
  const availabilityMatch = slotKey ? Boolean(availability[slotKey]) : null;
  const availScore = slotKey ? (availabilityMatch ? 1 : 0.5) : 1;

  const score = Math.round((skills.score * 0.45 + languages.score * 0.25 + availScore * 0.3) * 100);

  return {
    score,
    hasRequirements,
    matchedSkills: skills.matched,
    missingSkills: skills.missing,
    matchedLanguages: languages.matched,
    missingLanguages: languages.missing,
    availabilityKnown,
    availabilityMatch,
  };
}

export function rankByMatch(volunteers, event) {
  return volunteers
    .map((v) => {
      const breakdown = computeMatchBreakdown(v, event);
      return { ...v, match_score: breakdown.score, match_breakdown: breakdown };
    })
    .sort((a, b) => b.match_score - a.match_score);
}
