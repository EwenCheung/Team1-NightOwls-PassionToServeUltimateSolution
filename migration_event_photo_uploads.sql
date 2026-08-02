-- ============================================================
-- Migration: separate subject consent from uploader consent
--
-- Run AFTER migration_event_blog.sql. Fully additive.
--
-- See docs/feature/event-blog/SPEC.md
-- ============================================================


-- ── The gap this closes ──────────────────────────────────────────────────
--
-- `event_photos.consent_ok` records that the person who UPLOADED the photo
-- agreed to appear publicly. That is not the same question as whether the
-- people IN the photo agreed, and the original design quietly conflated
-- them: a volunteer who consented could upload a group shot containing
-- someone who had declined, and the photo would count as publishable.
--
-- Uploader consent can't answer for the subjects, and no automated check
-- can either — face recognition on migrant workers to enforce a privacy
-- rule would be a worse cure than the disease.
--
-- So the person who was actually in the room attests to it at upload time,
-- and the operator's review remains the backstop. Both are recorded, and a
-- photo needs both before it can be used.

ALTER TABLE event_photos
  ADD COLUMN IF NOT EXISTS subject_consent_attested BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN event_photos.consent_ok IS
  'The UPLOADER agreed to appear publicly (snapshot of their photo_consent at upload time).';

COMMENT ON COLUMN event_photos.subject_consent_attested IS
  'The uploader confirmed everyone visible in this photo is happy to appear publicly.';


-- Existing seeded rows predate the attestation. Photos that were already
-- marked consent_ok were curated by hand for the demo, so they are treated
-- as attested; anything without consent stays unusable either way.
UPDATE event_photos
SET subject_consent_attested = TRUE
WHERE consent_ok = TRUE;


-- ── Usable = both consents, and not dropped by the operator ─────────────
--
-- The partial index is redefined so it keeps matching the query in
-- models/operator/eventBlog.model.js. If those two ever drift, the index
-- silently stops being used rather than breaking loudly, so they are
-- changed together.
DROP INDEX IF EXISTS idx_event_photos_usable;

CREATE INDEX IF NOT EXISTS idx_event_photos_usable
  ON event_photos(event_id)
  WHERE consent_ok AND subject_consent_attested AND NOT excluded_by_operator;
