-- ============================================================
-- Migration: Event category (for interest-based matching)
-- Safe to run against a live/shared Supabase Postgres instance —
-- additive, no backfill needed (existing events get category = NULL,
-- which just sorts after any matched events, never breaks a query).
-- ============================================================

-- Single category per event, same vocabulary as beneficiaries.interests
-- / beneficiaries.activity_tags (see migration_beneficiary_onboarding.sql):
--   computer_literacy | language_literacy | financial_literacy
--   | sports_fitness | health_wellness | social_activities | arts_creativity
-- Validated client-side (operator event form), not a DB enum — same
-- convention as courses.track and beneficiaries.interests.
ALTER TABLE events ADD COLUMN IF NOT EXISTS category TEXT;

-- ============================================================
-- Notes for whoever wires up the operator-side event form
-- (see docs/feature/event-interest-matching-NOTES.md)
-- ============================================================
-- * This column is read by backend/models/beneficiary/events.model.js
--   to sort a beneficiary's event list so events matching their
--   interests/activity_tags appear first. It does nothing until
--   operators actually set it when creating/editing events.
-- * Existing events will have category = NULL until edited — they'll
--   just sort after matched events, not be hidden or broken.
-- ============================================================
