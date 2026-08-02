-- Correct the demo events seeded at the wrong instant.
--
-- seed_demo_events.sql built its timestamps as
--   CURRENT_DATE + offset + '19:00'::time
-- which is a `timestamp WITHOUT time zone`. Assigning that to a timestamptz
-- column makes Postgres interpret the wall clock in the SERVER's TimeZone,
-- and Supabase runs on UTC. So "English Conversation Class, 7pm" went in as
-- 19:00Z and rendered to a Singapore reader as 3:00am the following day.
--
-- Events created through the operator form were never affected: the browser
-- resolves the local time and sends a real UTC instant via toISOString().
-- Only the SQL-seeded rows are wrong, and they are wrong by exactly the
-- Singapore offset (+08:00, no DST since 1982).
--
-- Re-running this is safe. The WHERE clause matches only rows whose stored
-- UTC wall clock still equals the Singapore wall clock the seed intended —
-- which is precisely the broken state. Once corrected, the UTC time is eight
-- hours earlier and nothing matches.

UPDATE public.events e
SET start_ts = (e.start_ts AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Singapore',
    end_ts   = (e.end_ts   AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Singapore'
FROM (VALUES
  ('Pre-Loved Clothes Distribution',    '10:00'::time),
  ('Sunday Morning Yoga',               '08:30'::time),
  ('Basic Computer Skills Workshop',    '14:00'::time),
  ('English Conversation Class',        '19:00'::time),
  ('Zumba Fitness Session',             '18:30'::time),
  ('Financial Literacy: Saving Money',  '19:00'::time),
  ('Essential Supplies Distribution',   '10:00'::time),
  ('Guided Meditation and Rest',        '20:00'::time),
  ('Smartphone and Online Safety',      '19:00'::time),
  ('Health Screening Day',              '09:00'::time),
  ('Cooking on a Budget Workshop',      '17:00'::time)
) AS seeded(title, intended_start)
WHERE e.title = seeded.title
  AND (e.start_ts AT TIME ZONE 'UTC')::time = seeded.intended_start;

-- Verify: every row below should read as the wall clock a Singapore
-- volunteer would expect, matching the seed's own times above.
SELECT title,
       start_ts AT TIME ZONE 'Asia/Singapore' AS starts_sgt,
       end_ts   AT TIME ZONE 'Asia/Singapore' AS ends_sgt
FROM public.events
WHERE title IN (
  'Pre-Loved Clothes Distribution', 'Sunday Morning Yoga',
  'Basic Computer Skills Workshop', 'English Conversation Class',
  'Zumba Fitness Session', 'Financial Literacy: Saving Money',
  'Essential Supplies Distribution', 'Guided Meditation and Rest',
  'Smartphone and Online Safety', 'Health Screening Day',
  'Cooking on a Budget Workshop'
)
ORDER BY start_ts;
