-- ============================================================
-- Migration: announcement audiences (all roles) + read tracking
--
-- Safe to run against the live/shared Supabase instance. Additive except
-- for a one-off normalisation of existing `announcements.audience` values,
-- which is a bug fix (see below) rather than a destructive change.
--
-- See docs/feature/announcements-all-roles/SPEC.md
-- ============================================================


-- ── 1. Fix: audience values were case-mismatched ─────────────────────────
--
-- The operator announcement form posts capitalised values
-- ('All' | 'Participants' | 'Following'), but every beneficiary query
-- matches lowercase ('all' | 'participants' | 'following'), and nothing
-- normalises in between. Net effect: announcements created through the
-- operator UI were invisible to beneficiaries.
--
-- This normalises historical rows onto the new vocabulary. Application
-- code is updated in the same change so new rows are written correctly.
--
-- New vocabulary (TEXT, validated in application code — same convention
-- as courses.track and beneficiaries.interests, so adding a value later
-- doesn't need a migration):
--   everyone           -> all beneficiaries + all volunteers
--   all_beneficiaries  -> every beneficiary
--   all_volunteers     -> every volunteer
--   event_participants -> beneficiaries registered for announcements.event_id
--   event_volunteers   -> volunteers assigned to announcements.event_id

UPDATE public.announcements
SET audience = CASE lower(coalesce(audience, ''))
    WHEN 'all'          THEN 'all_beneficiaries'
    WHEN 'participants' THEN 'event_participants'
    -- 'following' has no meaning now that the follow feature is removed.
    -- Mapping to all_beneficiaries keeps these announcements reachable;
    -- the alternative is silently orphaning them.
    WHEN 'following'    THEN 'all_beneficiaries'
    WHEN ''             THEN 'all_beneficiaries'
    ELSE lower(audience)
END
WHERE audience IS NULL
   OR audience <> CASE lower(coalesce(audience, ''))
        WHEN 'all'          THEN 'all_beneficiaries'
        WHEN 'participants' THEN 'event_participants'
        WHEN 'following'    THEN 'all_beneficiaries'
        WHEN ''             THEN 'all_beneficiaries'
        ELSE lower(audience)
      END;

-- Audience should never be null going forward — an announcement with no
-- audience reaches nobody, which is never what an operator intended.
ALTER TABLE public.announcements
    ALTER COLUMN audience SET DEFAULT 'all_beneficiaries';


-- ── 2. Read tracking, shared across roles ────────────────────────────────
--
-- One table for every role: read semantics are identical, and a single
-- table means one unread-badge implementation instead of three.
--
-- Absence of a row means unread. Deliberate: no backfill is needed, and
-- every existing announcement correctly reads as "new" the first time
-- someone looks — which is also what makes a standing welcome
-- announcement work for new signups with no extra targeting machinery.
--
-- No FK on recipient_id: it points at either `beneficiaries` or
-- `volunteers` depending on recipient_role, which a single FK can't
-- express. Trade-off accepted — rows for a deleted user are orphaned
-- rather than cascaded. Harmless (they're only ever read via a join from
-- a logged-in user), but noted so nobody assumes referential integrity.

CREATE TABLE IF NOT EXISTS public.announcement_reads (
    announcement_id INTEGER NOT NULL,
    recipient_role  TEXT    NOT NULL,  -- 'beneficiary' | 'volunteer'
    recipient_id    INTEGER NOT NULL,
    read_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT announcement_reads_pkey
        PRIMARY KEY (announcement_id, recipient_role, recipient_id),
    CONSTRAINT announcement_reads_announcement_fkey
        FOREIGN KEY (announcement_id)
        REFERENCES public.announcements (announcement_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_announcement_reads_recipient
    ON public.announcement_reads (recipient_role, recipient_id);


-- ── 3. Standing welcome announcement ─────────────────────────────────────
--
-- Not special-cased anywhere in code: it's an ordinary all_beneficiaries
-- announcement. Because read state is per-recipient, every new beneficiary
-- sees it as unread on first login. Operators can edit or replace it later
-- without a deploy.
--
-- Attributed to the Passion To Serve organiser account seeded by
-- seed_demo_events.sql; falls back to the lowest operator_id if that
-- account doesn't exist on this database.
--
-- NOTE: title is VARCHAR(30) and description VARCHAR(250) — both strings
-- below are within those limits.

INSERT INTO public.announcements (operator_id, event_id, title, description, type, audience)
SELECT
    COALESCE(
        (SELECT operator_id FROM public.operators WHERE email = 'events@passiontoserve.org'),
        (SELECT MIN(operator_id) FROM public.operators)
    ),
    NULL,
    'Welcome to Passion To Serve',
    'Welcome! Browse upcoming events and join the ones you like. You can also learn new skills at your own pace in the Courses section, with notes in your own language.',
    'update',
    'all_beneficiaries'
WHERE EXISTS (SELECT 1 FROM public.operators)
  AND NOT EXISTS (
    SELECT 1 FROM public.announcements WHERE title = 'Welcome to Passion To Serve'
  );


-- ── Verify ───────────────────────────────────────────────────────────────
SELECT audience, COUNT(*) FROM public.announcements GROUP BY audience ORDER BY audience;
