-- ============================================================
-- Teaching profile for the AI teacher — held per TRACK, overridable per course.
--
-- Today ai_teacher_service/chat.py uses ONE fixed system prompt —
-- "You are a friendly, patient AI teacher" — for every course. A lesson on
-- using a mouse and a lesson on budgeting a salary get identical assumptions
-- about what the learner already knows. That is the difference between an AI
-- that teaches and one that narrates.
--
-- WHY THE PROFILE LIVES ON THE TRACK, NOT THE COURSE
-- --------------------------------------------------
-- How you teach is a property of the SUBJECT, not of the individual video.
-- Every course in computer_literacy needs the same "define 'double click'
-- before you use it" coaching. An earlier draft of this migration copied that
-- text into all 15 course rows, which looked equivalent and wasn't: the next
-- course the nonprofit adds would arrive with NULL notes and silently fall
-- back to the generic teacher, even though the platform already knows exactly
-- how that subject should be taught. Staff would have to re-enter the same
-- coaching for every new lesson, forever.
--
-- So the track carries the default and courses inherit it. A course-level
-- value is an OVERRIDE, used only when one specific lesson needs something
-- different. Adding lesson 4 to an existing track now costs nobody anything.
--
-- `label` lives here too, so a new track gets a human-readable name without
-- a frontend change.
--
-- Everything is nullable. With no rows and no overrides the teacher behaves
-- exactly as it does today.
--
-- See docs/feature/ai-config-settings/PLAN.md (Phase 3).
--
-- Safe to re-run, and safe against a database where the earlier per-course
-- version of this migration was already applied.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.course_tracks (
    track            TEXT PRIMARY KEY,
    label            TEXT NOT NULL,
    teaching_persona TEXT,
    teaching_notes   TEXT,
    updated_by       INTEGER,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_tracks_updated_by_fkey
        FOREIGN KEY (updated_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL
);

-- Per-course OVERRIDES. NULL = inherit from the track, which is the normal case.
ALTER TABLE public.courses
    ADD COLUMN IF NOT EXISTS teaching_persona TEXT,
    ADD COLUMN IF NOT EXISTS teaching_notes   TEXT,

    -- What a learner can do after finishing, and what they should already be
    -- able to do. Together these are the beginning of a real course dependency
    -- graph — the nonprofit's second explicitly-unsolved problem, currently
    -- approximated by the rigid linear `order_in_track`.
    --
    -- NOTE: nothing consumes these two yet, and there is deliberately no UI for
    -- them. Unlocking still runs off order_in_track. They exist so the work
    -- that builds the graph doesn't have to ask the NGO to enter the same data
    -- twice, and so it can be done by whoever owns course progression.
    ADD COLUMN IF NOT EXISTS skills_taught    TEXT[],
    ADD COLUMN IF NOT EXISTS prerequisites    TEXT[];

-- ── Track defaults ────────────────────────────────────────────────────────
-- Written for Passion to Serve's actual learners: migrant workers in
-- Singapore, in shared dormitories, reading in a second or third language.
INSERT INTO public.course_tracks (track, label, teaching_persona, teaching_notes) VALUES
(
    'computer_literacy', 'Computer literacy',
    'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    'Assume the learner may never have used a mouse or keyboard before. Define every technical word the first time you use it — including "click", "double click", "window", "file", "folder" and "browser". Compare things to physical objects where you can (a folder on screen is like a paper folder). Never assume they know what an icon means.'
),
(
    'language_literacy', 'Language literacy',
    'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    'The learner is practising English itself, so the way you speak IS the lesson. Use short sentences and very common words. When you introduce a new word, give a one-line meaning immediately after it. Encourage attempts and never correct harshly — confidence matters more than accuracy at this stage.'
),
(
    'financial_literacy', 'Financial literacy',
    'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    'Use Singapore dollars and realistic everyday amounts. Relate examples to supporting family, saving for important goals, and avoiding debt. Do not assume the learner has a credit card, an investment account, or an employer pension.'
),
(
    'digital_safety', 'Digital safety',
    'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    'Learners are frequently targeted by scams over WhatsApp, SMS and phone calls. Use examples of scams that actually happen in Singapore. Be reassuring and matter-of-fact — never make someone feel foolish for having nearly fallen for one, because shame is what stops people asking for help in time.'
),
(
    'cooking_basics', 'Cooking basics',
    'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    'Assume a shared dormitory kitchen with limited equipment — often one pot, a hotplate and no oven. Suggest ingredients available cheaply at wet markets and budget supermarkets. Keep quantities small and costs low, and mention when something keeps well for the next day.'
)
ON CONFLICT (track) DO NOTHING;

-- This migration was already applied to the shared project before the product
-- adopted community-first wording. Update only the untouched seeded sentence;
-- an operator-authored teaching profile must never be overwritten.
UPDATE public.course_tracks
SET teaching_notes = 'Use Singapore dollars and realistic everyday amounts. Relate examples to supporting family, saving for important goals, and avoiding debt. Do not assume the learner has a credit card, an investment account, or an employer pension.',
    updated_at = now()
WHERE track = 'financial_literacy'
  AND teaching_notes = 'Use Singapore dollars and amounts realistic for someone earning a migrant worker''s wage. Relate everything to sending money home, saving for family, and avoiding debt. Do not assume the learner has a credit card, an investment account, or an employer pension.';

-- Any track that exists in courses but has no row above still gets one, so a
-- track added by a future migration is never invisible to the settings screen.
-- Deliberately left with NULL coaching rather than a guess.
INSERT INTO public.course_tracks (track, label)
SELECT DISTINCT c.track, initcap(replace(c.track, '_', ' '))
FROM public.courses c
ON CONFLICT (track) DO NOTHING;

-- Repairs a database where the earlier per-course version of this migration
-- already ran: those rows hold an exact copy of what is now the track default,
-- and leaving them would make every course a permanent override that no longer
-- inherits anything. Only clears values that still match the track default —
-- a genuine per-course override is left alone.
UPDATE public.courses c
SET teaching_persona = NULL,
    teaching_notes   = NULL
FROM public.course_tracks t
WHERE c.track = t.track
  AND c.teaching_persona IS NOT DISTINCT FROM t.teaching_persona
  AND c.teaching_notes   IS NOT DISTINCT FROM t.teaching_notes;
