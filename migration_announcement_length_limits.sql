-- Removes the length caps on announcement title/description. These were
-- fixed VARCHAR sizes with no product reason behind them (title was only
-- ever truncated to fit, not because 30 chars was the right limit).
-- Widening to TEXT is additive and lossless — existing rows are untouched.
-- See docs/feature/operator-announcement-ai/SPEC.md
ALTER TABLE public.announcements ALTER COLUMN title TYPE TEXT;
ALTER TABLE public.announcements ALTER COLUMN description TYPE TEXT;
