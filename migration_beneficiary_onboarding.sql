-- ============================================================
-- Migration: Beneficiary onboarding fields
-- Safe to run against a live/shared Supabase Postgres instance —
-- uses IF NOT EXISTS throughout, no data loss, no backfill needed.
-- See docs/feature/beneficiary-onboarding/SPEC.md for design notes.
-- ============================================================

-- Course interests — matches courses.track values from
-- migration_beneficiary_courses.sql exactly (computer_literacy |
-- language_literacy | financial_literacy), so Planning/recommendations
-- can key straight off this array without a translation layer.
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS interests TEXT[];

-- General activity interests (not course tracks) — used for
-- event-type matching. Deliberately excludes anything implying
-- volunteering, since that's a separate account role/signup flow.
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS activity_tags TEXT[];

ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS learning_goal TEXT;

-- Optional self-assessment, per interest track: { computer_literacy:
-- "beginner" | "some_experience" | "confident", ... }. Only asked for
-- tracks the beneficiary picked in `interests`; skippable entirely.
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS starting_knowledge JSONB;

-- Explicit completeness flag, computed server-side in
-- profPg.model.js's updateProfilePg — replaces the old
-- `!!telegram` heuristic that lived duplicated in two frontend files.
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN NOT NULL DEFAULT false;

-- ============================================================
-- Notes
-- ============================================================
-- * `phone` column already exists (added by migration_supabase_auth.sql
--   for the phone-OTP path that was ultimately dropped — see root
--   CLAUDE.md). It's repurposed here as onboarding's required contact
--   field, replacing Telegram, and is no longer tied to OTP identity.
-- * `telegram` column is left as-is (still nullable, still read by
--   getRegistrationsByBeneficiary / getFavouritesByBeneficiary) but is
--   no longer collected anywhere in the app going forward.
-- * `interests` fixed value set: computer_literacy | language_literacy
--   | financial_literacy (validated client-side, not a DB enum, same
--   convention as courses.track).
-- * `activity_tags` fixed value set: sports_fitness | health_wellness
--   | social_activities | arts_creativity (validated client-side).
-- * `starting_knowledge` is optional and does not gate profile_completed.
-- * Preferred-language selection is being built separately by another
--   teammate (unmerged) — deliberately not touched by this migration
--   to avoid colliding with that work.
-- ============================================================
