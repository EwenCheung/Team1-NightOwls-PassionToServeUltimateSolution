// Single source of truth for "has this beneficiary finished onboarding?" —
// replaces the duplicated `!!telegram` check that used to live separately
// in router/index.js and Home.vue.
export function isProfileComplete(profile) {
  return !!profile?.profile_completed
}
