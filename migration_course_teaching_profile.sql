-- ============================================================
-- Per-course teaching profile for the AI teacher.
--
-- Today ai_teacher_service/chat.py uses ONE fixed system prompt —
-- "You are a friendly, patient AI teacher" — for every course. A lesson on
-- using a mouse and a lesson on budgeting a salary get identical assumptions
-- about what the learner already knows. That is the difference between an AI
-- that teaches and an AI that narrates.
--
-- These columns let the nonprofit tell the teacher how to teach each course,
-- in their own words, without a developer — the same principle as
-- ai_settings, applied to the beneficiary side.
--
-- Everything here is nullable. With all columns NULL the teacher behaves
-- exactly as it does today.
--
-- See docs/feature/ai-config-settings/PLAN.md (Phase 3).
--
-- Safe to re-run.
-- ============================================================

ALTER TABLE public.courses
    -- Who the teacher should be for this course. NULL = the built-in default.
    ADD COLUMN IF NOT EXISTS teaching_persona TEXT,

    -- How to teach THIS subject: what the learner may not know yet, which
    -- words to define, what to compare things to. The valuable field.
    ADD COLUMN IF NOT EXISTS teaching_notes   TEXT,

    -- What a learner can DO after finishing. Structured rather than prose
    -- because it is meant to be matched against `prerequisites` below.
    ADD COLUMN IF NOT EXISTS skills_taught    TEXT[],

    -- What they should already be able to do. Together with skills_taught
    -- this is the beginning of a real course dependency graph — the
    -- nonprofit's second explicitly-unsolved problem, currently approximated
    -- by the rigid linear `order_in_track`.
    --
    -- NOTE: nothing consumes these two yet. Course unlocking still runs off
    -- order_in_track. They are added here so the teaching-profile UI can
    -- capture the data now, rather than asking the NGO to enter it twice
    -- later. Wiring the graph touches the course-progression work and is
    -- deliberately left to whoever owns that.
    ADD COLUMN IF NOT EXISTS prerequisites    TEXT[];

-- Seeded per TRACK, because how you teach is mostly a property of the subject
-- rather than of the individual video. Each course is still independently
-- editable afterwards — this only means an operator starts from something
-- real instead of an empty box.
--
-- Written for Passion to Serve's actual learners: migrant workers in
-- Singapore, in shared dormitories, reading in a second or third language.

UPDATE public.courses SET
    teaching_persona = 'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    teaching_notes = 'Assume the learner may never have used a mouse or keyboard before. Define every technical word the first time you use it — including "click", "double click", "window", "file", "folder" and "browser". Compare things to physical objects where you can (a folder on screen is like a paper folder). Never assume they know what an icon means.'
WHERE track = 'computer_literacy' AND teaching_notes IS NULL;

UPDATE public.courses SET
    teaching_persona = 'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    teaching_notes = 'The learner is practising English itself, so the way you speak IS the lesson. Use short sentences and very common words. When you introduce a new word, give a one-line meaning immediately after it. Encourage attempts and never correct harshly — confidence matters more than accuracy at this stage.'
WHERE track = 'language_literacy' AND teaching_notes IS NULL;

UPDATE public.courses SET
    teaching_persona = 'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    teaching_notes = 'Use Singapore dollars and amounts realistic for someone earning a migrant worker''s wage. Relate everything to sending money home, saving for family, and avoiding debt. Do not assume the learner has a credit card, an investment account, or an employer pension.'
WHERE track = 'financial_literacy' AND teaching_notes IS NULL;

UPDATE public.courses SET
    teaching_persona = 'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    teaching_notes = 'Learners are frequently targeted by scams over WhatsApp, SMS and phone calls. Use examples of scams that actually happen in Singapore. Be reassuring and matter-of-fact — never make someone feel foolish for having nearly fallen for one, because shame is what stops people asking for help in time.'
WHERE track = 'digital_safety' AND teaching_notes IS NULL;

UPDATE public.courses SET
    teaching_persona = 'You are a patient teacher at a community centre in Singapore, teaching adults who work long hours and are studying in their free time.',
    teaching_notes = 'Assume a shared dormitory kitchen with limited equipment — often one pot, a hotplate and no oven. Suggest ingredients available cheaply at wet markets and budget supermarkets. Keep quantities small and costs low, and mention when something keeps well for the next day.'
WHERE track = 'cooking_basics' AND teaching_notes IS NULL;
