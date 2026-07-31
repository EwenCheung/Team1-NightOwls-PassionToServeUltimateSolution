-- ============================================================
-- Migration: add "Cooking Basics" course track
--
-- Additive only — inserts into the existing `courses` table, no schema
-- changes. Safe to run against the shared Supabase instance at any time.
--
-- Why this track: many beneficiaries cook in dormitory settings with
-- limited equipment and tight budgets. Content is chosen for minimal
-- kit (one pan/pot), cheap staple ingredients, and short runtimes.
-- Ordered simple -> flexible: one dish, then one-pot meals, then
-- cooking without following a recipe at all.
-- ============================================================

INSERT INTO public.courses (track, order_in_track, title, description, youtube_video_id) VALUES
('cooking_basics', 1, 'Egg Fried Rice in 5 Minutes', 'A complete meal from rice and eggs, using one pan.', 'qH__o17xHls'),
('cooking_basics', 2, 'Easy & Affordable One-Pot Meals', 'Filling meals cooked in a single pot, with very little washing up.', 'YAA9ccDJjJg'),
('cooking_basics', 3, 'Easy Dinners You Can Make Without a Recipe', 'Learn the patterns behind simple meals so you can cook with whatever you have.', 'W_8YliFlYmw')
ON CONFLICT (track, order_in_track) DO NOTHING;

-- Verify: expect 5 tracks, cooking_basics = 3
SELECT track, COUNT(*) FROM public.courses GROUP BY track ORDER BY track;
