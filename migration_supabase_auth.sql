-- ============================================================
-- Migration: switch beneficiaries to phone-based identity
-- Run this against your Neon/Postgres database before deploying
-- the Supabase auth backend code.
-- ============================================================

-- 1. Allow existing rows (created via Microsoft SSO) to coexist
--    with new phone-only rows. Both columns become nullable.
ALTER TABLE beneficiaries ALTER COLUMN email DROP NOT NULL;
ALTER TABLE beneficiaries ALTER COLUMN name  DROP NOT NULL;

-- 2. Add the phone column (nullable so existing rows are unaffected).
ALTER TABLE beneficiaries ADD COLUMN IF NOT EXISTS phone TEXT;

-- 3. Add a unique constraint so ON CONFLICT (phone) works in the
--    upsert query. Postgres UNIQUE allows multiple NULLs, so
--    pre-existing rows with phone = NULL will not conflict.
ALTER TABLE beneficiaries
  ADD CONSTRAINT beneficiaries_phone_key UNIQUE (phone);

-- ============================================================
-- Notes
-- ============================================================
-- * Existing rows (phone = NULL) remain valid — they were created
--   by the old Microsoft SSO flow and can be left as-is or deleted.
-- * New beneficiaries created via phone OTP will have:
--     phone  = E.164 number (+XXXXXXXXXXX)   — populated
--     email  = NULL                           — not collected
--     name   = NULL (until user updates profile)
-- * The operators table is unchanged; operators still use email as
--   their unique identifier (unchanged ON CONFLICT (email)).
-- ============================================================
