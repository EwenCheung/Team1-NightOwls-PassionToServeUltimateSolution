-- ============================================================
-- Migration: beneficiary personal course notes
--
-- Additive only — one new table, no changes to existing ones.
-- Safe to run against the shared Supabase instance at any time.
--
-- Distinct from `course_notes`, which holds ONE AI-generated note set
-- per course, shared by everyone. This table is the learner's own
-- writing: one row per (beneficiary, course), private to them.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.beneficiary_course_personal_notes (
    beneficiary_id INTEGER NOT NULL,
    course_id      INTEGER NOT NULL,
    content        TEXT NOT NULL DEFAULT '',
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT bcpn_pkey PRIMARY KEY (beneficiary_id, course_id),
    CONSTRAINT bcpn_beneficiary_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT bcpn_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_bcpn_beneficiary_id
    ON public.beneficiary_course_personal_notes (beneficiary_id);
