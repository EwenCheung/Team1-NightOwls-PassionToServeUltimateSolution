-- ============================================================
-- Beneficiary certificates, lesson badges, and real event completion.
--
-- Passion to Serve's own notes list two things as "have to do":
--   "Give certificate = Organizer send out certificate to the participants"
--   "Beneficiary can sign up for course, and complete them (to get certificate)"
--
-- Neither was possible. `certificates.volunteer_id` is NOT NULL with a hard FK
-- to volunteers, so a beneficiary row cannot be stored in it at all, and
-- volunteer_badges is volunteer-only too. A migrant worker could attend every
-- event and finish every course and receive nothing.
--
-- For this audience a certificate is not decoration — it is proof of skill to
-- show an employer, and it is the tangible output of the whole
-- skill-enhancement programme.
--
-- See the approved plan for the full reasoning.
--
-- Safe to re-run.
-- ============================================================

-- ── Certificates ──────────────────────────────────────────────────────────
--
-- One table, two kinds. They are the same thing to every consumer — "a
-- beneficiary earned a printable document, on a date" — and the awards page
-- wants one ordered list rather than a UNION ALL of two tables.
--
-- WHY EVERYTHING IS SNAPSHOTTED INTO THE ROW
-- ------------------------------------------
-- Track completion is "lessons done = lessons in track", and the right-hand
-- side GROWS when staff add a lesson (which has already happened twice — see
-- migration_cooking_basics_track.sql and migration_digital_safety_track.sql).
-- If completion were recomputed at read time, adding a 4th lesson to a
-- 3-lesson track would silently revoke the certificate of everyone who had
-- already finished it.
--
-- The same applies to events: an event can be renamed or deleted after
-- certificates go out. The document someone was handed must not change under
-- them. So title/subtitle/context_json/completed_on are all written once, at
-- the moment the award is earned, and never recomputed.
CREATE TABLE IF NOT EXISTS public.beneficiary_certificates (
    certificate_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    beneficiary_id INTEGER NOT NULL,
    kind           TEXT    NOT NULL,   -- 'event' | 'track'

    -- Exactly one of these is set at issue time. event_id may later become
    -- NULL if the event is deleted; the snapshot keeps the row printable.
    event_id       INTEGER,
    track          TEXT,

    -- Snapshot of what the certificate says. Never recomputed.
    title          TEXT NOT NULL,      -- 'Certificate of Participation' | 'Certificate of Completion'
    subtitle       TEXT,               -- event title | track label, as at issue time
    context_json   JSONB,              -- lesson titles / event date / organiser

    -- The honest date the thing was finished — the event's end date, or the
    -- date of the final lesson. NOT the date the operator clicked the button;
    -- that is issued_at.
    completed_on   DATE NOT NULL,
    issued_by      INTEGER,            -- operator who issued; NULL for self-earned track certs
    issued_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),

    CONSTRAINT bc_beneficiary_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT bc_event_fkey
        FOREIGN KEY (event_id)  REFERENCES public.events    (event_id)    ON DELETE SET NULL,
    CONSTRAINT bc_issued_by_fkey
        FOREIGN KEY (issued_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL,

    CONSTRAINT bc_kind_chk CHECK (kind IN ('event', 'track')),

    -- Note the asymmetry — it is deliberate, not an oversight. An event
    -- certificate is NOT required to still have an event_id, because
    -- ON DELETE SET NULL fires when the event is deleted. Writing
    -- "kind='event' AND event_id IS NOT NULL" here would make DELETE FROM
    -- events raise a check violation and break operator event deletion.
    -- Application code enforces non-null on insert instead.
    CONSTRAINT bc_target_chk CHECK (
        (kind = 'event' AND track IS NULL)
     OR (kind = 'track' AND track IS NOT NULL AND event_id IS NULL)
    )
);

-- Idempotency. Partial indexes, because event_id/track are each NULL for the
-- other kind and a plain composite unique would constrain nothing. These are
-- what make pressing "End Event" twice a no-op.
--
-- Anything inserting against these must repeat the predicate in the conflict
-- target — ON CONFLICT (beneficiary_id, event_id) WHERE kind = 'event' — or
-- Postgres raises "no unique or exclusion constraint matching the ON CONFLICT
-- specification".
CREATE UNIQUE INDEX IF NOT EXISTS uq_bc_event
    ON public.beneficiary_certificates (beneficiary_id, event_id) WHERE kind = 'event';
CREATE UNIQUE INDEX IF NOT EXISTS uq_bc_track
    ON public.beneficiary_certificates (beneficiary_id, track)    WHERE kind = 'track';

CREATE INDEX IF NOT EXISTS idx_bc_beneficiary ON public.beneficiary_certificates (beneficiary_id);
CREATE INDEX IF NOT EXISTS idx_bc_event       ON public.beneficiary_certificates (event_id);

-- ── Track icon ────────────────────────────────────────────────────────────
-- Per-lesson badges are DERIVED from beneficiary_course_progress rows rather
-- than seeded into badge_definitions — that way adding a course automatically
-- creates its badge, with no seed to drift. The icon is the one thing those
-- rows don't carry, so it lives on the track (same rationale as
-- course_tracks.label already documented in database.sql).
ALTER TABLE public.course_tracks
    ADD COLUMN IF NOT EXISTS icon TEXT;

UPDATE public.course_tracks SET icon = v.icon
FROM (VALUES
    ('computer_literacy',  '💻'),
    ('language_literacy',  '💬'),
    ('financial_literacy', '💰'),
    ('digital_safety',     '🛡️'),
    ('cooking_basics',     '🍳')
) AS v(track, icon)
WHERE public.course_tracks.track = v.track
  AND public.course_tracks.icon IS NULL;   -- never overwrite an operator's choice

-- ── Event completion ──────────────────────────────────────────────────────
-- There is no lifecycle state on events today; "past" is derived as
-- end_ts < NOW() in two places. But ending an event is now a deliberate
-- operator action with consequences — volunteer hours and participant
-- certificates are released — so it needs a record of who did it and when.
--
-- Deliberately additive: nothing else keys off these columns. Event filtering,
-- the beneficiary feed, attendance locking and publishing all keep deriving
-- from end_ts. completed_at means "the organiser closed this out and released
-- everything", which is a different fact from "the end time has passed".
ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS completed_by INTEGER;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'events_completed_by_fkey'
    ) THEN
        ALTER TABLE public.events
            ADD CONSTRAINT events_completed_by_fkey
            FOREIGN KEY (completed_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL;
    END IF;
END $$;

-- ── Backfill ──────────────────────────────────────────────────────────────
-- Track certificates are awarded at write time, inside markComplete. Anyone
-- who finished a track before this shipped would otherwise get nothing, so
-- award them here — dated MAX(completed_at), i.e. when they actually earned
-- it, not when we noticed.
--
-- Re-running after a lesson is added correctly awards nobody new and revokes
-- nobody: ON CONFLICT DO NOTHING plus the HAVING clause only ever adds.
INSERT INTO public.beneficiary_certificates
    (beneficiary_id, kind, track, title, subtitle, context_json, completed_on, issued_at)
SELECT
    p.beneficiary_id,
    'track',
    c.track,
    'Certificate of Completion',
    COALESCE(t.label, initcap(replace(c.track, '_', ' '))),
    jsonb_build_object(
        'lesson_count',  COUNT(DISTINCT p.course_id),
        'lesson_titles', to_jsonb(ARRAY_AGG(DISTINCT c.title)),
        'skills',        '[]'::jsonb,
        'backfilled',    true
    ),
    MAX(p.completed_at)::date,
    MAX(p.completed_at)
FROM public.beneficiary_course_progress p
JOIN public.courses c            ON c.course_id = p.course_id
LEFT JOIN public.course_tracks t ON t.track     = c.track
GROUP BY p.beneficiary_id, c.track, t.label
HAVING COUNT(DISTINCT p.course_id) =
       (SELECT COUNT(*) FROM public.courses c3 WHERE c3.track = c.track)
ON CONFLICT (beneficiary_id, track) WHERE kind = 'track' DO NOTHING;
