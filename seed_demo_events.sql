-- ============================================================
-- Seed: realistic Passion To Serve demo events
--
-- Populates the events calendar so Home and the Calendar pages have
-- something meaningful to show. Event types are taken from the
-- nonprofit's own programme list in CLAUDE.md: distribution of
-- pre-loved/essential items, wellness sessions (yoga/zumba/meditation),
-- and skill-enhancement programmes.
--
-- Dates are RELATIVE to CURRENT_DATE (not hardcoded), so this stays
-- useful no matter which day you run or demo it. Range is roughly
-- -6 days to +26 days, which fills the current month view and spills
-- into the next so month navigation has content too.
--
-- Idempotent: re-running will not create duplicates (guarded by title).
-- ============================================================

-- 1. A dedicated organiser account so demo events aren't attributed to
--    a teammate's personal operator row.
INSERT INTO public.operators (email, name)
VALUES ('events@passiontoserve.org', 'Passion To Serve')
ON CONFLICT (email) DO NOTHING;

-- 2. The events themselves.
INSERT INTO public.events (
  operator_id, title, subheader, description, location,
  start_ts, end_ts, max_signups, max_volunteers
)
SELECT
  o.operator_id,
  v.title,
  v.subheader,
  v.description,
  v.location,
  -- Times below are Singapore wall-clock: '19:00' means a class that starts
  -- at 7pm for someone standing in Singapore. Building the value without
  -- AT TIME ZONE produces a `timestamp without time zone`, which Postgres
  -- then reads in the SERVER's TimeZone on the way into a timestamptz column
  -- — and Supabase runs on UTC, so 19:00 was stored as 19:00Z and displayed
  -- as 3am the next morning. CURRENT_DATE has the same problem (it's "today"
  -- in UTC, which is yesterday until 8am local), so the date comes from
  -- Singapore too.
  ((NOW() AT TIME ZONE 'Asia/Singapore')::date + v.day_offset * INTERVAL '1 day' + v.start_time::time) AT TIME ZONE 'Asia/Singapore',
  ((NOW() AT TIME ZONE 'Asia/Singapore')::date + v.day_offset * INTERVAL '1 day' + v.end_time::time)   AT TIME ZONE 'Asia/Singapore',
  v.max_signups,
  v.max_volunteers
FROM (
  SELECT operator_id FROM public.operators WHERE email = 'events@passiontoserve.org'
) o,
(VALUES
  -- ── Recently past (so the calendar isn't empty looking backwards) ──
  ('Pre-Loved Clothes Distribution',
   'Free clothing and household items',
   'Collect good-quality pre-loved clothes, shoes and household items. No registration fee. Please bring your own bag.',
   'Kranji Recreation Centre', -6, '10:00', '15:00', 200, 15),

  ('Sunday Morning Yoga',
   'Gentle stretching for tired bodies',
   'A beginner-friendly yoga session focused on relieving back and shoulder strain. Mats provided. No experience needed.',
   'Tuas South Recreation Centre', -3, '08:30', '09:30', 40, 4),

  -- ── This week ──
  ('Basic Computer Skills Workshop',
   'Using a computer from scratch',
   'Hands-on introduction to using a computer: turning it on, using a mouse and keyboard, and browsing the internet safely.',
   'Penjuru Recreation Centre', 1, '14:00', '16:00', 30, 6),

  ('English Conversation Class',
   'Practise everyday English',
   'Small-group practice for everyday situations: at the clinic, at the shop, and talking with supervisors. All levels welcome.',
   'Soon Lee Recreation Centre', 3, '19:00', '20:30', 25, 5),

  ('Zumba Fitness Session',
   'Dance workout, all levels',
   'High-energy dance fitness session. No experience needed, just come in comfortable clothes and bring water.',
   'Kranji Recreation Centre', 5, '18:30', '19:30', 60, 4),

  -- ── Next week ──
  ('Financial Literacy: Saving Money',
   'Budgeting and sending money home',
   'Learn to plan a monthly budget, understand remittance charges, and avoid high-cost borrowing.',
   'Westlite Dormitory, Toh Guan', 9, '19:00', '20:30', 35, 5),

  ('Essential Supplies Distribution',
   'Toiletries and daily necessities',
   'Distribution of toiletries, towels and other daily essentials. Open to all residents, no registration needed.',
   'Terusan Recreation Centre', 11, '10:00', '14:00', 250, 20),

  ('Guided Meditation and Rest',
   'Wind down and reset',
   'A quiet guided meditation session to help with stress and sleep. Suitable for complete beginners.',
   'Tuas South Recreation Centre', 13, '20:00', '21:00', 40, 3),

  -- ── Following weeks (so next-month navigation has content) ──
  ('Smartphone and Online Safety',
   'Spot scams before they cost you',
   'Recognise common phishing messages, fake job offers and remittance scams, and learn how to secure your accounts.',
   'Penjuru Recreation Centre', 18, '19:00', '20:30', 40, 5),

  ('Health Screening Day',
   'Free basic health checks',
   'Free blood pressure, blood sugar and general health checks with volunteer healthcare professionals.',
   'Kranji Recreation Centre', 22, '09:00', '15:00', 150, 25),

  ('Cooking on a Budget Workshop',
   'Simple meals, small kitchen',
   'Practical session on cooking cheap, filling meals with limited equipment and shared kitchen space.',
   'Soon Lee Recreation Centre', 26, '17:00', '19:00', 30, 6)
) AS v(title, subheader, description, location, day_offset, start_time, end_time, max_signups, max_volunteers)
WHERE NOT EXISTS (
  SELECT 1 FROM public.events e WHERE e.title = v.title
);

-- 3. Verify — expect 11 seeded events plus anything already there.
SELECT title, location, start_ts::date AS on_date
FROM public.events
ORDER BY start_ts;
