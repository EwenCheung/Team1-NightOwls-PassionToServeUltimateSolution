-- ============================================================
-- Migration: event publish workflow (draft -> published)
--
-- Adds a draft/published state to events. New events are created as
-- drafts (column default false) so an operator can staff and build
-- out logistics before beneficiaries see the event. Volunteers are
-- unaffected by this state — they can already see/sign up for a
-- draft event. See docs/feature/event-publish-workflow/SPEC.md.
--
-- Backfills every pre-existing event to published, since beneficiaries
-- may already be registered/favourited against them and nothing
-- currently visible should disappear when this migration lands.
-- ============================================================

ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE;

UPDATE public.events
SET is_published = true,
    published_at = created_at
WHERE is_published = false;
