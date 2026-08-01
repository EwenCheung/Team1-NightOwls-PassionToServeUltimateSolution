-- Adds a freeform "tell us about yourself" field to the volunteer profile.
-- Read by POST /volunteer/profile/suggest-skills to suggest skills via AI;
-- saved/edited like any other profile field otherwise.
-- See docs/feature/volunteer-profile-ai-assist/SPEC.md
ALTER TABLE public.volunteers ADD COLUMN IF NOT EXISTS background TEXT;
