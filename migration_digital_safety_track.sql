-- ============================================================
-- Migration: add "Digital Safety" course track
--
-- Additive only — inserts into the existing `courses` table, no schema
-- changes. Safe to run against the shared Supabase instance at any time.
--
-- Why this track: migrant workers in Singapore are disproportionately
-- targeted by remittance, job-offer, and impersonation scams. Of all the
-- content we could add, this has the highest real-world stakes, and it
-- pairs naturally with the existing computer literacy track.
-- ============================================================

INSERT INTO public.courses (track, order_in_track, title, description, youtube_video_id) VALUES
('digital_safety', 1, 'How to Spot Phishing Scams', 'What phishing is, how it works, and the warning signs to look for.', 'P0HeMNM6veI'),
('digital_safety', 2, 'How to Spot Scams: Advice From an Ex-Scammer', 'Common tricks scammers use, explained by someone who used to run them.', '-GGdeW3CAgU'),
('digital_safety', 3, 'Two-Factor Authentication Explained', 'Add a second lock to your accounts so a stolen password is not enough.', 'rq_yYNAUQCg')
ON CONFLICT (track, order_in_track) DO NOTHING;
