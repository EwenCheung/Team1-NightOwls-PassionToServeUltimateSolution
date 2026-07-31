-- ============================================================
-- Migration: Beneficiary Course Library, Progression & AI Notes
-- Safe to run against a live/shared Supabase Postgres instance —
-- uses IF NOT EXISTS / ON CONFLICT throughout, no ALTERs of
-- existing tables.
-- See docs/feature/beneficiary-course-library/SPEC.md for design notes.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.courses (
    course_id        INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    track            TEXT    NOT NULL,   -- computer_literacy | language_literacy | financial_literacy
    order_in_track   INTEGER NOT NULL,   -- position within the track; 1 unlocks first, others unlock sequentially
    title            TEXT    NOT NULL,
    description      TEXT,
    youtube_video_id TEXT    NOT NULL,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT courses_track_order_unique UNIQUE (track, order_in_track)
);

-- Presence of a row = that beneficiary has completed that course.
-- "available" / "locked" are derived at read-time, not stored (mirrors
-- how registrations/favourites/follows already work in database.sql).
CREATE TABLE IF NOT EXISTS public.beneficiary_course_progress (
    beneficiary_id INTEGER NOT NULL,
    course_id      INTEGER NOT NULL,
    completed_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT bcp_pkey PRIMARY KEY (beneficiary_id, course_id),
    CONSTRAINT bcp_beneficiary_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT bcp_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_bcp_beneficiary_id ON public.beneficiary_course_progress (beneficiary_id);

-- One cached AI note set per course, shared across all beneficiaries
-- (see PLAN.md open questions — personalization is future work).
CREATE TABLE IF NOT EXISTS public.course_notes (
    course_id    INTEGER PRIMARY KEY,
    content      JSONB,                        -- { summary, keyPoints[] }
    status       TEXT NOT NULL DEFAULT 'failed', -- ready | failed
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_notes_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);

-- ── Seed data — mirrors frontend/src/data/mockCourses.js exactly ──────────
INSERT INTO public.courses (track, order_in_track, title, description, youtube_video_id) VALUES
('computer_literacy',  1, 'Computer Training for Beginners — Lesson 1', 'What a computer is and its basic components.', 'fRv5rfHpkO4'),
('computer_literacy',  2, 'Computer Literacy — Introduction & Basics', 'Using windows, keyboard shortcuts, and everyday navigation.', 'WpUTsnZwd3Q'),
('computer_literacy',  3, 'Computer & Technology Basics Course', 'A fuller walkthrough for anyone brand new to computers.', 'y2kg3MOk1sY'),
('language_literacy',  1, 'Learn English Conversation for Beginners', 'Basic conversation practice for absolute beginners.', 'QONzSMqxzWU'),
('language_literacy',  2, 'Everyday English Conversation Practice', 'Real-life dialogues you can use day to day.', 'P5TaP4PHt-s'),
('language_literacy',  3, 'How to Improve English Speaking Skills', 'Practical tips to build speaking confidence.', 'wttRdsLMEk4'),
('financial_literacy', 1, 'Personal Finance For Beginners — Budgeting', 'Part 1 of a beginner-friendly budgeting series.', 'S6c9cKVd-3E'),
('financial_literacy', 2, 'How to Make a Budget — Beginner''s Guide', 'Build a budget from scratch, step by step.', '-Of_WRjDrx0'),
('financial_literacy', 3, 'Everything You Need to Know About Budgeting', 'A concise recap of the essentials.', 'Lgi0hi88-4Q')
ON CONFLICT (track, order_in_track) DO NOTHING;
