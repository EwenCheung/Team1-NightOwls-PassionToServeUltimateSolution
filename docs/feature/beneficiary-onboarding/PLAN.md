# Beneficiary Onboarding — Plan

## Idea

Today's beneficiary onboarding modal (`Onboarding.vue`) collects a Telegram handle and nothing else, and "profile complete" is duplicated `!!telegram` logic in two files (`router/index.js` and `Home.vue`). This gives Planning — the beneficiary AI selling point in root `CLAUDE.md` ("plans a personalised route from the beneficiary's own profile and tells them what to learn next") — no actual profile to plan from.

This reworks onboarding to collect what Planning needs (a real contact phone number replacing Telegram, course interests, activity interests, a stated learning goal, and an optional per-track skill self-assessment) and replaces the ad hoc completeness check with one explicit `profile_completed` flag computed in one place. Preferred-language selection is intentionally excluded — a teammate is separately building a language toggle (unmerged at time of writing), so it's left for that work rather than duplicated here.

Also removes the phone/OTP auth guidance from root `CLAUDE.md`, which no longer matches what's built — beneficiary auth is Supabase email + password; phone OTP (Twilio) was considered but dropped due to Twilio's paywall.

## Plan

### Phase 1 — Schema
- Add `interests`, `activity_tags`, `learning_goal`, `starting_knowledge`, `profile_completed` to `beneficiaries` via an additive migration (`migration_beneficiary_onboarding.sql`), following the existing `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` pattern.
- `phone` column already exists (from `migration_supabase_auth.sql`'s dropped phone-OTP path) — repurposed as onboarding's required contact field, replacing Telegram. No new column needed for it.
- `telegram` column stays (still read by operator attendance-validation queries elsewhere) but is dropped from the onboarding form.

### Phase 2 — Backend
- `profPg.model.js`: widen `allowUpdateFields` to include `phone`, handle array-typed fields (`interests`, `activity_tags`) in the dynamic `SET` builder, compute `profile_completed` server-side after applying an update (true once `phone`, non-empty `interests`, and `learning_goal` are all present — `name` is read-only in this flow so it's not a completion gate here beyond already being set at signup).
- `auth.controller.js` (`me`): add the new fields to the hand-picked response object — required, or the frontend can never see them. `phone` is already included today.

### Phase 3 — Frontend
- `Onboarding.vue`: replace the Telegram step with a read-only name confirmation + phone number + optional photo upload; replace the empty interest picker with two grouped multi-selects (course tracks, activity tags); add a new step for `learning_goal` + `starting_knowledge`.
- New `useProfileCompletion.js` composable: single `isProfileComplete(profile)` function.
- `router/index.js` and `Home.vue`: both swap their inline `!!telegram` check for the shared composable.

## Open questions

- Where the in-progress language toggle ends up living (a teammate's unmerged work) — once it lands, decide whether it belongs in this onboarding flow too, or stays wherever it's currently being built.
- Whether `learning_goal`/`starting_knowledge` later need their own edit surface on `/profile` (separate from onboarding) once Planning/recommendations are built — out of scope here, onboarding is write-once-then-editable-nowhere-yet, same as other profile fields today.
