-- ============================================================
-- Migration: Post-course quizzes + translated notes
-- Additive only (new tables, no ALTERs on existing ones) — safe to
-- run against the live shared Supabase instance.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.course_quizzes (
    course_id    INTEGER PRIMARY KEY,
    content      JSONB,                          -- [{ question, options: [...], correctIndex }, ...]
    status       TEXT NOT NULL DEFAULT 'failed',  -- ready | failed
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_quizzes_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);

-- English notes stay in the existing `course_notes` table (unchanged).
-- Non-English notes live here, keyed by (course_id, lang), so we never
-- have to touch the already-working course_notes table/logic.
CREATE TABLE IF NOT EXISTS public.course_notes_translations (
    course_id    INTEGER NOT NULL,
    lang         TEXT    NOT NULL,   -- e.g. 'ta' (Tamil), 'bn' (Bengali), 'zh' (Mandarin), 'id' (Bahasa Indonesia)
    content      JSONB,
    status       TEXT NOT NULL DEFAULT 'failed',
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT cnt_pkey PRIMARY KEY (course_id, lang),
    CONSTRAINT cnt_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);
