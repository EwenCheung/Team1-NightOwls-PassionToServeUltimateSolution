// Shared audience vocabulary for announcements.
//
// Kept as plain strings rather than a Postgres enum, matching the existing
// convention for courses.track and beneficiaries.interests: values are
// validated in application code so adding one later doesn't need a
// migration. See docs/feature/announcements-all-roles/SPEC.md.

export const AUDIENCES = {
  EVERYONE: "everyone",
  ALL_BENEFICIARIES: "all_beneficiaries",
  ALL_VOLUNTEERS: "all_volunteers",
  EVENT_PARTICIPANTS: "event_participants",
  EVENT_VOLUNTEERS: "event_volunteers",
  // Everyone attached to one event: registered beneficiaries plus assigned
  // volunteers. This avoids forcing organisers to choose between sending an
  // event update globally or leaving one of the two event groups out.
  EVENT_PEOPLE: "event_people",
  // Narrower than EVENT_PARTICIPANTS: only people actually marked present.
  // Used by the certificate notification, where telling a no-show their
  // certificate is ready would be worse than sending nothing.
  EVENT_ATTENDEES: "event_attendees",
};

export const VALID_AUDIENCES = Object.values(AUDIENCES);

// Audiences that only make sense attached to a specific event.
export const EVENT_SCOPED_AUDIENCES = [
  AUDIENCES.EVENT_PARTICIPANTS,
  AUDIENCES.EVENT_VOLUNTEERS,
  AUDIENCES.EVENT_PEOPLE,
  AUDIENCES.EVENT_ATTENDEES,
];

// Legacy values, including the capitalised ones the operator form used to
// post. The form sent 'All' while every beneficiary query matched 'all',
// so announcements created through the UI were invisible to beneficiaries.
// Normalising on write means that can't recur, and old clients keep working.
const LEGACY_MAP = {
  all: AUDIENCES.ALL_BENEFICIARIES,
  participants: AUDIENCES.EVENT_PARTICIPANTS,
  // The follow feature was removed, so "following" has no meaning. Mapping
  // to all_beneficiaries keeps such announcements reachable rather than
  // silently orphaning them.
  following: AUDIENCES.ALL_BENEFICIARIES,
};

/**
 * Normalises any incoming audience value to the current vocabulary.
 * Case-insensitive, accepts legacy names, and falls back to the safest
 * option (all_beneficiaries) rather than writing a value nothing matches.
 */
export function normaliseAudience(value) {
  const key = String(value ?? "").trim().toLowerCase();
  if (!key) return AUDIENCES.ALL_BENEFICIARIES;
  if (VALID_AUDIENCES.includes(key)) return key;
  if (LEGACY_MAP[key]) return LEGACY_MAP[key];
  return AUDIENCES.ALL_BENEFICIARIES;
}

export function isEventScoped(audience) {
  return EVENT_SCOPED_AUDIENCES.includes(normaliseAudience(audience));
}
