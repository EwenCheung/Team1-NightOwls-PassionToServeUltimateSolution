-- ============================================================
-- Migration: event photos + AI-drafted event blog
--
-- Safe to run against the live/shared Supabase instance. Fully additive:
-- two new tables and two new columns, no changes to existing data.
--
-- See docs/feature/event-blog/SPEC.md
-- ============================================================


-- ── 1. Photo consent, captured per person at event signup ────────────────
--
-- Default FALSE, deliberately. The subjects of these photos are migrant
-- workers and the blog is a publicly readable page, so consent has to be
-- given rather than withheld. Anyone who signed up before this migration
-- lands is treated as not having consented, which is the correct default
-- rather than a gap to backfill.

ALTER TABLE registrations
  ADD COLUMN IF NOT EXISTS photo_consent BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE volunteer_assignments
  ADD COLUMN IF NOT EXISTS photo_consent BOOLEAN NOT NULL DEFAULT FALSE;


-- ── 2. event_photos ──────────────────────────────────────────────────────
--
-- One row per photo uploaded for an event.
--
-- The upload form itself is out of scope for now (photos are seeded), but
-- the table is shaped as though uploads were real so that wiring a form to
-- it later is additive rather than a rewrite.
--
-- uploader_id has no FK: it points at beneficiaries, volunteers or
-- operators depending on uploader_role. Same reasoning as
-- announcement_reads.recipient_id — Postgres can't FK one column at three
-- tables, and an enum-per-table split would be worse.

CREATE TABLE IF NOT EXISTS event_photos (
  photo_id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id      INT NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
  url           TEXT NOT NULL,
  caption       TEXT,
  uploader_role TEXT NOT NULL CHECK (uploader_role IN ('beneficiary', 'volunteer', 'operator')),
  uploader_id   INT,

  -- Snapshot of the uploader's consent AT UPLOAD TIME, not a live join back
  -- to the signup row.
  --
  -- Two reasons. First, if someone later withdraws consent that must not
  -- silently rewrite the provenance of an already-published post; handling
  -- a withdrawal is a human decision (the operator unpublishes), not an
  -- invisible data change. Second, it makes "may this photo be used?" a
  -- single column rather than a three-way join, which is much harder to
  -- get wrong in the one place where getting it wrong actually matters.
  consent_ok    BOOLEAN NOT NULL DEFAULT FALSE,

  -- Operator dropped this photo from the post. Kept rather than deleted so
  -- the choice is reversible and the upload isn't destroyed.
  excluded_by_operator BOOLEAN NOT NULL DEFAULT FALSE,

  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_photos_event ON event_photos(event_id);

-- The hot path is "photos this event may actually publish", which is what
-- both the AI payload builder and the public page ask for.
CREATE INDEX IF NOT EXISTS idx_event_photos_usable
  ON event_photos(event_id)
  WHERE consent_ok AND NOT excluded_by_operator;


-- ── 3. event_blogs ───────────────────────────────────────────────────────
--
-- One post per event (UNIQUE on event_id). Regenerating overwrites the
-- draft in place rather than accumulating versions — for a small team,
-- three half-written drafts of the same recap is a worse problem than
-- losing a draft they were going to rewrite anyway.

CREATE TABLE IF NOT EXISTS event_blogs (
  blog_id       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id      INT NOT NULL UNIQUE REFERENCES events(event_id) ON DELETE CASCADE,
  operator_id   INT REFERENCES operators(operator_id) ON DELETE SET NULL,

  title         VARCHAR(120) NOT NULL,
  intro         TEXT,

  -- [{ "heading": "...", "paragraphs": ["...", "..."] }]
  --
  -- Structured rather than one markdown blob so the operator edits discrete
  -- sections, the public page owns its own typography, and the model can't
  -- return an unbroken wall of text.
  body          JSONB NOT NULL DEFAULT '[]'::jsonb,

  closing       TEXT,
  hero_photo_id INT REFERENCES event_photos(photo_id) ON DELETE SET NULL,

  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),

  -- Drives the "AI-generated" label in the UI. Per CLAUDE.md, generated
  -- content must be visibly labelled as such.
  ai_generated  BOOLEAN NOT NULL DEFAULT TRUE,
  ai_model      TEXT,
  edited_by_operator BOOLEAN NOT NULL DEFAULT FALSE,

  published_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The public index reads published posts newest-first and nothing else.
CREATE INDEX IF NOT EXISTS idx_event_blogs_published
  ON event_blogs(published_at DESC)
  WHERE status = 'published';

-- A published post must have a publish timestamp, and a draft must not.
-- Cheap invariant, and it stops a draft ever sorting into the public index.
ALTER TABLE event_blogs DROP CONSTRAINT IF EXISTS event_blogs_published_at_matches_status;
ALTER TABLE event_blogs ADD CONSTRAINT event_blogs_published_at_matches_status
  CHECK (
    (status = 'published' AND published_at IS NOT NULL)
    OR (status = 'draft' AND published_at IS NULL)
  );
