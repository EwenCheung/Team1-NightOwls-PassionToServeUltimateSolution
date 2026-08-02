-- ============================================================
-- Passion To Serve — full demo dataset
--
--   Wipes the transactional tables and replaces them with ~7 months of
--   coherent history, so every screen reads as an organisation that has been
--   running this platform since February rather than a dev database.
--
--   Run AFTER backend/scripts/seed_auth_users.mjs, which creates the 25
--   Supabase Auth accounts (password Abcd@1234). Auth users and the rows below
--   are linked by EMAIL, not by user_id — see auth.controller.js.
--
--   Design notes, personas and row-count targets:
--     docs/feature/demo-seed-data/{PLAN,SPEC}.md
--
--   Re-runnable: every PK that is referenced elsewhere is written explicitly,
--   and all sequences are reset at the end.
-- ============================================================

BEGIN;

-- ── Time anchor ─────────────────────────────────────────────────────────────
-- Everything is an offset in whole weeks from the most recent SUNDAY, so the
-- dataset never goes stale and the volunteer badge engine's ISO-week streak
-- arithmetic still lines up whenever this is run.
--
-- Sunday specifically, because that is the rest day for most of the community
-- Passion To Serve serves — it is the only day a distribution drive or a
-- literacy class can actually be attended, and it is when the org runs them.
--
-- Timestamps are built as (date + time) AT TIME ZONE 'Asia/Singapore'. Never
-- bare: Supabase's server clock is UTC, so a bare '19:00' lands in a
-- timestamptz column as 19:00Z and displays as 3am the next morning. That bug
-- is what migration_fix_seed_event_timezone.sql exists to clean up.
CREATE OR REPLACE FUNCTION pg_temp.sun0() RETURNS date LANGUAGE sql STABLE AS $$
  SELECT (NOW() AT TIME ZONE 'Asia/Singapore')::date
         - EXTRACT(DOW FROM (NOW() AT TIME ZONE 'Asia/Singapore')::date)::int
$$;

CREATE OR REPLACE FUNCTION pg_temp.ts(weeks int, t text) RETURNS timestamptz LANGUAGE sql STABLE AS $$
  SELECT ((pg_temp.sun0() + weeks * 7) + t::time) AT TIME ZONE 'Asia/Singapore'
$$;


-- ============================================================
-- 1. WIPE
-- ============================================================
-- ai_settings.updated_by and course_tracks.updated_by are FKs to operators.
-- They are declared ON DELETE SET NULL, but TRUNCATE ... CASCADE does NOT
-- honour that — it truncates the referencing table outright, which would wipe
-- the org's AI settings and the five course teaching personas along with
-- everything else. Nulling them first lets the wipe below name every table
-- explicitly and drop CASCADE entirely.
UPDATE ai_settings   SET updated_by = NULL;
UPDATE course_tracks SET updated_by = NULL;

-- Kept deliberately (authored content + AI output that cost real money):
--   courses, course_tracks, course_notes, course_notes_translations,
--   course_quizzes, badge_definitions, ai_settings
TRUNCATE
  announcement_reads, announcements, beneficiary_certificates,
  beneficiary_course_personal_notes, beneficiary_course_progress, broadcast_log,
  certificates, event_blogs, event_photos, event_tasks, favourites, follows,
  form_fields, form_submissions, operator_calendar, registrations, session,
  task_interests, volunteer_assignments, volunteer_badges,
  events, forms, beneficiaries, volunteers
  RESTART IDENTITY;

-- operators cannot be TRUNCATEd, even here: Postgres refuses to truncate a
-- table that any un-truncated table references, and it checks the CONSTRAINT,
-- not whether rows exist — so the two kept tables above block it no matter what
-- we nulled. DELETE respects their ON DELETE SET NULL and is fine at this size;
-- the sequence is reset explicitly at the end of the file anyway.
DELETE FROM operators;


-- ============================================================
-- 2. OPERATORS
-- ============================================================
-- Event ownership is split three ways on purpose: the dashboard's "Latest
-- Event", the people table and every announcement byline read operator_id, and
-- a single-owner dataset makes the whole thing look like one person's project.
--
-- operator_id 0 is load-bearing: backend/helpers/requireAuth.js hardcodes it as
-- the AUTH_DISABLED dev operator. Same story for volunteer_id 4 and
-- beneficiary_id 0 below. Mapping them onto real personas means local dev with
-- auth off lands on an account with history instead of an empty one.
INSERT INTO operators (operator_id, email, name, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  (0, 'vivian_operator1@gmail.com', 'Vivian Ng',     pg_temp.ts(-30,'09:00'), pg_temp.ts(-30,'09:00')),
  (1, 'alvin_operator1@gmail.com',  'Alvin Rajan',   pg_temp.ts(-30,'09:00'), pg_temp.ts(-30,'09:00')),
  (2, 'mei_operator1@gmail.com',    'Mei Ling Chua', pg_temp.ts(-28,'09:00'), pg_temp.ts(-28,'09:00'));


-- ============================================================
-- 3. VOLUNTEERS
-- ============================================================
-- skills / languages / availability all feed computeMatchBreakdown()
-- (backend/utils/matching.js): skills 45% + languages 25% + availability 30%.
-- They have to genuinely differ between people, otherwise every opportunity
-- shows the same match % and the whole AI-matching story falls flat on stage.
--
-- availability keys are the 21 {day}_{morning|afternoon|evening} slots from
-- frontend/src/pages/Volunteer/Portal.vue. Stored as a real jsonb object, not a
-- JSON string — matching.js does Object.keys() on it.

-- 3a. The ten accounts with logins (volunteer1..10@gmail.com / Abcd@1234)
INSERT INTO volunteers (volunteer_id, email, name, phone, skills, languages, availability, background, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  (4,  'volunteer1@gmail.com',  'Alice Tan',    '+6591110001',
       ARRAY['Teaching','Computer Literacy Training','IT Support'], ARRAY['English','Mandarin'],
       '{"sun_morning":true,"sun_afternoon":true,"sun_evening":true,"mon_evening":true}'::jsonb,
       'Retired secondary school teacher. I have been helping with the computer classes since they started and I am happy to take a group on my own.',
       pg_temp.ts(-26,'09:00'), pg_temp.ts(-2,'09:00')),

  (5,  'volunteer2@gmail.com',  'Ben Kumar',    '+6591110002',
       ARRAY['Driving','Admin / Data Entry','Event Planning'], ARRAY['English','Tamil'],
       '{"sun_morning":true,"mon_evening":true,"wed_evening":true}'::jsonb,
       'I drive a van for work so I usually help move the collected items between the warehouse and the distribution site.',
       pg_temp.ts(-25,'09:00'), pg_temp.ts(-3,'09:00')),

  (6,  'volunteer3@gmail.com',  'Chandra Rao',  '+6591110003',
       ARRAY['Translation / Interpretation','Teaching','Tutoring'], ARRAY['English','Tamil','Bengali'],
       '{"sun_morning":true,"sun_afternoon":true}'::jsonb,
       'I translate for the Tamil and Bengali speakers at the workshops. Took a few months off for family reasons and have just come back.',
       pg_temp.ts(-25,'09:00'), pg_temp.ts(-6,'09:00')),

  (7,  'volunteer4@gmail.com',  'Divya Menon',  '+6591110004',
       ARRAY['First Aid / CPR','Nursing / Medical'], ARRAY['English','Tamil'],
       '{"sun_morning":true}'::jsonb,
       'Staff nurse. I run the first-aid corner at the health screenings and the sports mornings.',
       pg_temp.ts(-20,'09:00'), pg_temp.ts(-4,'09:00')),

  (8,  'volunteer5@gmail.com',  'Ethan Lim',    '+6591110005',
       ARRAY['Photography / Videography','Social Media','Graphic Design'], ARRAY['English','Mandarin'],
       '{"sun_afternoon":true,"sun_evening":true}'::jsonb,
       'Freelance photographer. I cover the events and hand the photos over for the write-ups.',
       pg_temp.ts(-18,'09:00'), pg_temp.ts(-5,'09:00')),

  (9,  'volunteer6@gmail.com',  'Farah Ismail', '+6591110006',
       ARRAY['Cooking','Event Planning'], ARRAY['English','Malay','Bahasa Indonesia'],
       '{"sun_morning":true,"sun_afternoon":true,"sun_evening":true}'::jsonb,
       'I help plan and cook for the community meals, and I lead the budget cooking workshop.',
       pg_temp.ts(-16,'09:00'), pg_temp.ts(-7,'09:00')),

  (10, 'volunteer7@gmail.com',  'Gerald Ong',   '+6591110007',
       ARRAY['Financial Literacy Coaching','Public Speaking'], ARRAY['English','Mandarin'],
       '{"sun_afternoon":true}'::jsonb,
       'I work in a bank and run the saving and remittance sessions on Sunday afternoons.',
       pg_temp.ts(-14,'09:00'), pg_temp.ts(-8,'09:00')),

  (11, 'volunteer8@gmail.com',  'Hui Shan Goh', '+6591110008',
       ARRAY['Sports Coaching','Music / Performing Arts'], ARRAY['English','Mandarin'],
       '{"sun_morning":true}'::jsonb,
       'PE teacher. I organise the cricket and sports mornings.',
       pg_temp.ts(-10,'09:00'), pg_temp.ts(-9,'09:00')),

  (12, 'volunteer9@gmail.com',  'Irfan Rahman', '+6591110009',
       ARRAY['Graphic Design','Admin / Data Entry'], ARRAY['English','Malay','Bengali'],
       '{"mon_evening":true,"tue_evening":true,"thu_evening":true}'::jsonb,
       'Design student. I make the posters and the notice board flyers, mostly on weekday evenings.',
       pg_temp.ts(-7,'09:00'), pg_temp.ts(-7,'09:00')),

  -- One deliberately brand-new volunteer, so the "almost everything still
  -- locked" badge wall and the empty-ish shift list are both proven to render.
  (13, 'volunteer10@gmail.com', 'Jocelyn Wee',  '+6591110010',
       ARRAY['Childcare','Counselling'], ARRAY['English','Mandarin'],
       '{"sun_morning":true}'::jsonb,
       'Just signed up. I would like to help with the children at the distribution days.',
       pg_temp.ts(-3,'09:00'), pg_temp.ts(-3,'09:00'));

-- 3b. Background volunteers — no login, @seed.local so they can never collide
-- with a real signup. The operator's people table and the Kanban "in charge"
-- picker need more than ten names before they look like a real roster.
INSERT INTO volunteers (volunteer_id, email, name, phone, skills, languages, availability, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  (14, 'volunteer14@seed.local', 'Kavitha Menon',  '+6591110014', ARRAY['Teaching','Tutoring'],                             ARRAY['English','Tamil'],                        '{"sun_morning":true}'::jsonb,                       pg_temp.ts(-24,'09:00'), pg_temp.ts(-24,'09:00')),
  (15, 'volunteer15@seed.local', 'Lim Wei Sheng',  '+6591110015', ARRAY['Driving','Event Planning'],                        ARRAY['English','Mandarin'],                     '{"sun_morning":true,"sun_afternoon":true}'::jsonb,  pg_temp.ts(-23,'09:00'), pg_temp.ts(-23,'09:00')),
  (16, 'volunteer16@seed.local', 'Marcus Teo',     '+6591110016', ARRAY['IT Support','Computer Literacy Training'],         ARRAY['English','Mandarin'],                     '{"sun_afternoon":true}'::jsonb,                     pg_temp.ts(-21,'09:00'), pg_temp.ts(-21,'09:00')),
  (17, 'volunteer17@seed.local', 'Nadia Hassan',   '+6591110017', ARRAY['Cooking','Childcare'],                             ARRAY['English','Malay'],                        '{"sun_morning":true}'::jsonb,                       pg_temp.ts(-19,'09:00'), pg_temp.ts(-19,'09:00')),
  (18, 'volunteer18@seed.local', 'Priya Balan',    '+6591110018', ARRAY['First Aid / CPR','Counselling'],                   ARRAY['English','Tamil'],                        '{"sun_morning":true}'::jsonb,                       pg_temp.ts(-17,'09:00'), pg_temp.ts(-17,'09:00')),
  (19, 'volunteer19@seed.local', 'Ryan Koh',       '+6591110019', ARRAY['Photography / Videography','Social Media'],        ARRAY['English'],                                '{"sun_afternoon":true}'::jsonb,                     pg_temp.ts(-15,'09:00'), pg_temp.ts(-15,'09:00')),
  (20, 'volunteer20@seed.local', 'Sharifah Aziz',  '+6591110020', ARRAY['Translation / Interpretation','Admin / Data Entry'], ARRAY['English','Malay','Bahasa Indonesia'],   '{"sun_morning":true}'::jsonb,                       pg_temp.ts(-13,'09:00'), pg_temp.ts(-13,'09:00')),
  (21, 'volunteer21@seed.local', 'Thomas Ng',      '+6591110021', ARRAY['Event Planning','Public Speaking','Fundraising'],  ARRAY['English','Mandarin'],                     '{"wed_evening":true,"sun_morning":true}'::jsonb,    pg_temp.ts(-11,'09:00'), pg_temp.ts(-11,'09:00'));

-- 3c. The rest of the roster (ids 22-53), generated. A distribution drive asks
-- for 20 volunteers; with only eighteen people on the books every drive shows
-- as understaffed and the operator's roster page looks like a pilot, not an
-- organisation that has been running this since February.
INSERT INTO volunteers (volunteer_id, email, name, phone, skills, languages, availability, created_at, updated_at)
OVERRIDING SYSTEM VALUE
SELECT
  22 + i,
  'volunteer' || (22 + i) || '@seed.local',
  (ARRAY['Wei Jie','Siew Ling','Arun','Meera','Daniel','Rachel','Haziq','Nurain','Jason','Cheryl',
         'Vikram','Deepa','Shafiq','Amirah','Kelvin','Joanne'])[(i % 16) + 1]
    || ' ' ||
  (ARRAY['Tan','Lim','Nair','Rahman','Chua','Subramaniam','Wong','Yusof'])[((i / 16) % 8) + 1],
  '+65911' || lpad((30000 + i)::text, 5, '0'),
  -- CASE, not an indexed ARRAY[ARRAY[...]]: subscripting a multidimensional
  -- array with one index returns a scalar, and Postgres will not accept inner
  -- arrays of differing lengths in the first place.
  CASE i % 8
    WHEN 0 THEN ARRAY['Teaching','Tutoring']
    WHEN 1 THEN ARRAY['Driving','Event Planning']
    WHEN 2 THEN ARRAY['Admin / Data Entry','Social Media']
    WHEN 3 THEN ARRAY['First Aid / CPR','Childcare']
    WHEN 4 THEN ARRAY['Cooking','Fundraising']
    WHEN 5 THEN ARRAY['IT Support','Graphic Design']
    WHEN 6 THEN ARRAY['Translation / Interpretation','Public Speaking']
    ELSE        ARRAY['Sports Coaching','Photography / Videography'] END,
  CASE i % 6
    WHEN 0 THEN ARRAY['English','Mandarin']
    WHEN 1 THEN ARRAY['English','Tamil']
    WHEN 2 THEN ARRAY['English','Malay']
    WHEN 3 THEN ARRAY['English','Bengali']
    WHEN 4 THEN ARRAY['English']
    ELSE        ARRAY['English','Bahasa Indonesia'] END,
  (ARRAY['{"sun_morning":true}', '{"sun_afternoon":true}', '{"sun_morning":true,"sun_afternoon":true}',
         '{"sun_morning":true,"sun_evening":true}', '{"sat_morning":true,"sun_morning":true}'])[(i % 5) + 1]::jsonb,
  pg_temp.ts(-25 + (i % 23), '09:00'),
  pg_temp.ts(-25 + (i % 23), '09:00')
FROM generate_series(0, 31) AS i;


-- ============================================================
-- 4. BENEFICIARIES (community members)
-- ============================================================
-- interests must use courses.track values — the planning/recommendation code
-- keys straight off this array with no translation layer. activity_tags is the
-- separate 4-value event-matching vocabulary. Both fixed sets are validated
-- client-side, not by a DB enum (see migration_beneficiary_onboarding.sql).

-- 4a. The twelve accounts with logins (participant1..12@gmail.com / Abcd@1234)
INSERT INTO beneficiaries (beneficiary_id, email, name, phone, interests, activity_tags, learning_goal, starting_knowledge, profile_completed, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  -- beneficiary_id 0 = the AUTH_DISABLED dev beneficiary. Longest-running learner.
  (0,  'participant1@gmail.com',  'Aminul Islam',   '+6581110001', ARRAY['computer_literacy'],                      ARRAY['social_activities'],                 'I want to fill in work forms on a computer by myself',        '{"computer_literacy":"beginner"}'::jsonb,                                 true,  pg_temp.ts(-25,'12:00'), pg_temp.ts(-1,'12:00')),
  (3,  'participant2@gmail.com',  'Rahim Sheikh',   '+6581110002', ARRAY['language_literacy'],                      ARRAY['social_activities','sports_fitness'], 'I want to talk to my supervisor in English without help',     '{"language_literacy":"beginner"}'::jsonb,                                 true,  pg_temp.ts(-22,'12:00'), pg_temp.ts(-2,'12:00')),
  (4,  'participant3@gmail.com',  'Kumar Selvam',   '+6581110003', ARRAY['financial_literacy','computer_literacy'], ARRAY['social_activities'],                 'I want to send money home without losing so much to fees',    '{"financial_literacy":"some_experience","computer_literacy":"beginner"}'::jsonb, true, pg_temp.ts(-21,'12:00'), pg_temp.ts(-2,'12:00')),
  (5,  'participant4@gmail.com',  'Maung Win',      '+6581110004', ARRAY['computer_literacy'],                      ARRAY['health_wellness'],                   'I do not want to be cheated by fake messages',                '{"computer_literacy":"some_experience"}'::jsonb,                          true,  pg_temp.ts(-19,'12:00'), pg_temp.ts(-3,'12:00')),
  (6,  'participant5@gmail.com',  'Nurul Aisyah',   '+6581110005', ARRAY['language_literacy'],                      ARRAY['health_wellness','arts_creativity'], 'I want to cook cheaper meals for my roommates',               '{"language_literacy":"some_experience"}'::jsonb,                          true,  pg_temp.ts(-18,'12:00'), pg_temp.ts(-2,'12:00')),
  (7,  'participant6@gmail.com',  'Hasan Ali',      '+6581110006', ARRAY['computer_literacy'],                      ARRAY['sports_fitness'],                    'I want to learn to type',                                     '{"computer_literacy":"beginner"}'::jsonb,                                 true,  pg_temp.ts(-8,'12:00'),  pg_temp.ts(-4,'12:00')),
  (8,  'participant7@gmail.com',  'Sunil Thapa',    '+6581110007', ARRAY['language_literacy','financial_literacy'], ARRAY['social_activities'],                 'I want to read the letters the office gives me',               '{"language_literacy":"confident","financial_literacy":"beginner"}'::jsonb, true,  pg_temp.ts(-20,'12:00'), pg_temp.ts(-1,'12:00')),
  -- Events only, no courses — proves the events-only path still renders.
  (9,  'participant8@gmail.com',  'Miguel Santos',  '+6581110008', NULL,                                            ARRAY['social_activities'],                 NULL,                                                          NULL,                                                                      true,  pg_temp.ts(-24,'12:00'), pg_temp.ts(-5,'12:00')),
  (10, 'participant9@gmail.com',  'Zaw Htet',       '+6581110009', ARRAY['computer_literacy'],                      ARRAY['health_wellness'],                   'I want to know if a message is a scam before I click',         '{"computer_literacy":"some_experience"}'::jsonb,                          true,  pg_temp.ts(-12,'12:00'), pg_temp.ts(-2,'12:00')),
  -- Star learner: two completed tracks, the "route finished" showcase.
  (11, 'participant10@gmail.com', 'Ravi Chandran',  '+6581110010', ARRAY['computer_literacy','financial_literacy'], ARRAY['social_activities','arts_creativity'], 'I want an office job one day',                              '{"computer_literacy":"confident","financial_literacy":"confident"}'::jsonb, true, pg_temp.ts(-25,'12:00'), pg_temp.ts(-1,'12:00')),
  (12, 'participant11@gmail.com', 'Siti Mariam',    '+6581110011', NULL,                                            ARRAY['health_wellness','sports_fitness'],  NULL,                                                          NULL,                                                                      true,  pg_temp.ts(-23,'12:00'), pg_temp.ts(-3,'12:00')),
  -- Onboarded three days ago, zero history. Deliberate empty state.
  (13, 'participant12@gmail.com', 'Arjun Pillai',   '+6581110012', ARRAY['language_literacy'],                      ARRAY['social_activities'],                 'I want to improve my English',                                '{"language_literacy":"beginner"}'::jsonb,                                 true,  pg_temp.ts(0,'12:00'),   pg_temp.ts(0,'12:00'));

-- 4b. Background members (ids 20-179) — no login. This block is the single most
-- important part of the seed for "does not look empty": a distribution drive
-- with 250 places has to be able to show ~150 people turning up, and it cannot
-- do that out of twelve demo accounts. Names are combined from a first-name and
-- surname pool reflecting the communities Passion To Serve actually serves.
--
-- Roughly 80% have a completed profile — a real NGO's database is not uniformly
-- filled in, and the operator's people table should show the gaps.
INSERT INTO beneficiaries (beneficiary_id, email, name, phone, interests, activity_tags, profile_completed, created_at, updated_at) OVERRIDING SYSTEM VALUE
SELECT
  20 + i,
  'participant' || (20 + i) || '@seed.local',
  (ARRAY['Shahin','Jashim','Selvam','Anand','Thura','Kyaw','Budi','Agus','Ramesh','Bishnu',
         'Jomar','Danilo','Faruk','Abdul','Murugan','Vijay','Htet','Zaw','Eko','Rizky',
         'Suman','Prakash','Nelson','Arnel','Rafiqul','Nizam','Saravanan','Dinesh','Aung','Moe',
         'Joko','Bayu','Ganesh','Mahesh','Roel','Edgar','Shamim','Belal','Karthik','Senthil'])[(i % 40) + 1]
    || ' ' ||
  (ARRAY['Alam','Uddin','Raj','Kumar','Aung','Min','Santoso','Pratama','Gurung','Tamang',
         'Reyes','Cruz','Haque','Karim','Pillai','Anand','Naing','Lin','Wibowo','Hidayat'])[((i / 40) % 20) + 1],
  '+65812' || lpad((20000 + i)::text, 5, '0'),
  CASE i % 5 WHEN 0 THEN ARRAY['computer_literacy'] WHEN 1 THEN ARRAY['language_literacy']
             WHEN 2 THEN ARRAY['financial_literacy'] WHEN 3 THEN ARRAY['computer_literacy','language_literacy'] ELSE NULL END,
  CASE i % 4 WHEN 0 THEN ARRAY['social_activities'] WHEN 1 THEN ARRAY['health_wellness']
             WHEN 2 THEN ARRAY['sports_fitness'] ELSE ARRAY['arts_creativity'] END,
  (i % 5) <> 0,
  pg_temp.ts(-25 + (i % 25), '12:00'),
  pg_temp.ts(-25 + (i % 25), '12:00')
FROM generate_series(0, 159) AS i;


-- ============================================================
-- 5. FORMS  (before events — events.form_id references them)
-- ============================================================
INSERT INTO forms (id, title, published, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Financial Literacy Workshop — sign-up questions', true, pg_temp.ts(-5,'10:00'),  pg_temp.ts(-5,'10:00')),
  (2, 'Digital Safety Session — sign-up questions',      true, pg_temp.ts(-2,'10:00'),  pg_temp.ts(-2,'10:00')),
  (3, 'Cooking on a Budget — sign-up questions',         true, pg_temp.ts(-1,'10:00'),  pg_temp.ts(-1,'10:00')),
  (4, 'Resume Workshop — sign-up questions',             true, pg_temp.ts(0,'10:00'),   pg_temp.ts(0,'10:00')),
  (5, 'Excel for Beginners — sign-up questions',         true, pg_temp.ts(0,'14:00'),   pg_temp.ts(0,'14:00'));

-- All four supported field types are used (migration_form_field_types.sql), so
-- the operator's response viewer and the beneficiary's sign-up form both have
-- every widget exercised.
INSERT INTO form_fields (form_id, name, label, required, max_len, sort_order, type, options) VALUES
  (1, 'experience_with_money_management', 'How would you describe your experience managing money?', false, 50,  0, 'dropdown',     ARRAY['I am just starting','I keep some track','I budget every month']),
  (1, 'topics_you_want_covered',          'Which topics do you most want covered?',                 false, 200, 1, 'multi_select', ARRAY['Saving','Sending money home','Avoiding debt','Bank accounts','Insurance']),
  (1, 'anything_we_should_know',          'Anything we should know to help you take part?',         false, 200, 2, 'text',         NULL),

  (2, 'do_you_use_a_smartphone',   'Do you use a smartphone every day?',                     true,  20,  0, 'single_select', ARRAY['Yes','No','Sometimes']),
  (2, 'preferred_language',        'Which language would you like the session in?',          false, 30,  1, 'dropdown',      ARRAY['English','Tamil','Bengali','Mandarin','Bahasa Indonesia','Burmese']),
  (2, 'what_worries_you_most',     'What worries you most about scams?',                     false, 200, 2, 'text',          NULL),

  (3, 'cooking_experience',    'How often do you cook for yourself?',                  false, 40,  0, 'dropdown',      ARRAY['Never','Once or twice a week','Most days']),
  (3, 'dietary_restrictions',  'Any dietary restrictions we should plan around?',      false, 100, 1, 'multi_select', ARRAY['Halal','Vegetarian','No beef','No pork','None']),
  (3, 'kitchen_access',        'Do you have access to a kitchen where you stay?',      true,  20,  2, 'single_select', ARRAY['Yes, shared','Yes, my own','No']),

  (4, 'current_work',      'What kind of work do you do now?',                     false, 100, 0, 'text',          NULL),
  (4, 'do_you_have_a_cv',  'Do you already have a resume or CV?',                  true,  20,  1, 'single_select', ARRAY['Yes','No','I am not sure']),
  (4, 'role_you_want',     'What kind of role would you like to move into?',       false, 150, 2, 'text',          NULL),

  (5, 'excel_level', 'Have you used Excel or Google Sheets before?', false, 40,  0, 'dropdown', ARRAY['Never','A little','Fairly often']),
  (5, 'goal',        'What would you like to be able to do by the end?', false, 200, 1, 'text',  NULL);


-- ============================================================
-- 6. EVENTS
-- ============================================================
-- A weekly Sunday backbone rotating distribution -> wellness ->
-- skill_enhancement, which is how the programme list describes their actual
-- cadence and gives each category ~9 instances (enough for the volunteer depth
-- badges to trigger).
--
-- Two different taxonomies are both set on every row, on purpose:
--   category      3 values, drives the AI task playbook (utils/generateTasks.js)
--                 and the badge depth groups
--   interest_tags 7 values, drives beneficiary event matching
-- See migration_event_interest_tags.sql for why these could not be one column.
--
-- num_signups / num_volunteers / num_favourites are NOT set here. They have no
-- DB trigger (they are maintained in application code), so they are recomputed
-- from the actual rows at the end of this file instead — they cannot drift.

INSERT INTO events (
  event_id, operator_id, title, subheader, description, location,
  start_ts, end_ts, max_signups, max_volunteers, volunteer_hours,
  category, interest_tags, skills_needed, languages_needed, poster,
  is_published, published_at, completed_at, completed_by, form_id
)
OVERRIDING SYSTEM VALUE
SELECT
  v.event_id, v.operator_id, v.title, v.subheader, v.description, v.location,
  pg_temp.ts(v.wk, v.start_t), pg_temp.ts(v.wk, v.end_t),
  v.max_signups, v.max_volunteers, v.volunteer_hours,
  v.category, v.interest_tags, v.skills_needed, v.languages_needed,
  'https://kyvhmefewirciqfaytjd.supabase.co/storage/v1/object/public/uploads/CTG_Pic'
    || ((v.event_id % 4) + 1) || '.jpg',
  v.is_published,
  CASE WHEN v.is_published THEN pg_temp.ts(v.wk - 4, '09:00') END,
  CASE WHEN v.wk <= 0 THEN pg_temp.ts(v.wk, v.end_t) + INTERVAL '1 day' END,
  CASE WHEN v.wk <= 0 THEN v.operator_id END,
  v.form_id
FROM (VALUES
  -- ── Past: 26 completed events, weeks -25 .. 0 ────────────────────────────
  (1, 1, -25, 'Chinese New Year Care Pack Distribution', 'Festive packs for the dormitories',
      'Rice, oil, biscuits and a red packet for every family who comes. No registration fee, please bring your own bag. Collected with the help of three condominiums in Bukit Timah.',
      'Kranji Recreation Centre', '10:00','15:00', 220, 20, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Event Planning'], ARRAY['English','Tamil','Bengali'], true, 1::int),
  (2, 0, -24, 'Morning Yoga & Stretch', 'Gentle stretching for tired bodies',
      'A beginner-friendly session focused on relieving back and shoulder strain after a long week. Mats provided, no experience needed.',
      'Tuas South Recreation Centre', '08:30','09:30', 40, 4, 3, 'wellness', ARRAY['health_wellness','sports_fitness'], ARRAY['Sports Coaching','First Aid / CPR'], ARRAY['English'], true, NULL::int),
  (3, 0, -23, 'Computer Basics: Mouse, Keyboard & Email', 'Start from the very beginning',
      'For anyone who has never used a computer. We cover holding a mouse, typing, and opening an email — one helper for every two learners.',
      'RECHARGE Centre, Sembawang', '14:00','17:00', 30, 8, 4, 'skill_enhancement', ARRAY['computer_literacy'], ARRAY['Teaching','Computer Literacy Training'], ARRAY['English','Bengali'], true, NULL::int),
  (4, 1, -22, 'Pre-Loved Clothes Distribution', 'Free clothing and household items',
      'Good-quality pre-loved clothes, shoes and household items, sorted by size the day before. Please bring your own bag.',
      'Soon Lee Recreation Centre', '10:00','15:00', 200, 18, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry'], ARRAY['English','Tamil'], true, NULL::int),
  (5, 0, -21, 'Zumba Fitness Session', 'Music, movement, no experience needed',
      'An hour of easy dance fitness. Come as you are — most people have never done it before either.',
      'Terusan Recreation Centre', '09:00','10:00', 60, 4, 3, 'wellness', ARRAY['health_wellness','sports_fitness'], ARRAY['Sports Coaching','Music / Performing Arts'], ARRAY['English'], true, NULL::int),
  (6, 0, -20, 'English Conversation Class (Beginner)', 'Practise speaking, not grammar drills',
      'Small groups with a volunteer in each. We practise the things you actually need: the clinic, the supermarket, talking to your supervisor.',
      'Penjuru Recreation Club', '14:00','16:30', 25, 8, 4, 'skill_enhancement', ARRAY['language_literacy'], ARRAY['Teaching','Translation / Interpretation'], ARRAY['English','Tamil','Bengali'], true, NULL::int),
  (7, 1, -19, 'GIFTIK Collection & Sorting Drive', 'Sorting day at the warehouse',
      'Volunteer-only session: unload the collection lorry, sort by category and size, and pack for next week''s distribution.',
      'Jurong Penjuru Warehouse', '09:00','14:00', 30, 22, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry','Event Planning'], ARRAY['English','Mandarin'], true, NULL::int),
  (8, 0, -18, 'Guided Meditation & Rest', 'A quiet hour',
      'Breathing and guided rest for anyone who is not sleeping well. You can lie down for the whole session if you want to.',
      'Westlite Woodlands Dormitory', '19:30','20:30', 35, 3, 3, 'wellness', ARRAY['health_wellness'], ARRAY['Counselling','First Aid / CPR'], ARRAY['English','Tamil'], true, NULL::int),
  (9, 0, -17, 'Financial Literacy: Saving & Remittance', 'Keep more of what you send home',
      'What the remittance fees actually cost you over a year, and how to set aside a small amount every month without feeling it.',
      'RECHARGE Centre, Sembawang', '14:00','16:30', 35, 5, 4, 'skill_enhancement', ARRAY['financial_literacy'], ARRAY['Financial Literacy Coaching','Public Speaking'], ARRAY['English','Tamil','Bengali'], true, NULL::int),
  (10, 1, -16, 'Essential Supplies Distribution', 'Toiletries, towels and dry goods',
      'Monthly essentials collection. One pack per person, please bring your work pass so we can tick you off the list.',
      'Kranji Recreation Centre', '10:00','15:00', 250, 20, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry'], ARRAY['English','Bengali','Burmese'], true, NULL::int),
  (11, 2, -15, 'Health Screening Day', 'Free basic checks',
      'Blood pressure, blood sugar and BMI checks with volunteer nurses, plus a short talk on managing long shifts in the heat.',
      'Soon Lee Recreation Centre', '09:00','13:00', 150, 12, 4, 'wellness', ARRAY['health_wellness'], ARRAY['Nursing / Medical','First Aid / CPR'], ARRAY['English','Tamil','Bengali'], true, NULL::int),
  (12, 0, -14, 'Digital Safety: Spotting Scams', 'The messages that are trying to trick you',
      'Real examples of the scams going around Singapore right now — job offers, parcel messages, fake police calls — and what to do when you get one.',
      'Penjuru Recreation Club', '14:00','16:00', 40, 5, 4, 'skill_enhancement', ARRAY['computer_literacy'], ARRAY['Teaching','IT Support'], ARRAY['English','Mandarin','Bengali'], true, NULL::int),
  (13, 1, -13, 'Pre-Loved Clothes Distribution', 'Free clothing and household items',
      'Second clothes distribution of the season, with a bigger shoe collection this time thanks to a corporate drive.',
      'Cochrane Lodge II', '10:00','15:00', 200, 18, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Event Planning'], ARRAY['English','Tamil'], true, NULL::int),
  (14, 2, -12, 'Cricket & Community Sports Morning', 'Bring your team',
      'Informal cricket and sepak takraw. Teams form on the day — turn up alone and we will put you in one.',
      'Tuas South Recreation Centre', '08:00','12:00', 80, 6, 4, 'wellness', ARRAY['sports_fitness','social_activities'], ARRAY['Sports Coaching','First Aid / CPR'], ARRAY['English','Tamil'], true, NULL::int),
  (15, 0, -11, 'Cooking on a Budget Workshop', 'One pot, one hotplate, under $3',
      'Cooking for a shared dormitory kitchen: one pot, one hotplate, no oven. Everything we make uses ingredients from the wet market.',
      'Westlite Woodlands Dormitory', '18:00','20:00', 30, 6, 4, 'skill_enhancement', ARRAY['social_activities','arts_creativity'], ARRAY['Cooking','Event Planning'], ARRAY['English','Malay','Bahasa Indonesia'], true, NULL::int),
  (16, 1, -10, 'Festive Care Pack Distribution', 'Packs for the festive season',
      'Festive care packs put together with two partner companies. Includes dates, snacks and a phone top-up card.',
      'Kranji Recreation Centre', '10:00','15:00', 240, 20, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry'], ARRAY['English','Bengali','Bahasa Indonesia'], true, NULL::int),
  (17, 0, -9, 'Morning Yoga & Stretch', 'Gentle stretching for tired bodies',
      'Same gentle session as before — several people have been coming every month since February.',
      'Terusan Recreation Centre', '08:30','09:30', 40, 4, 3, 'wellness', ARRAY['health_wellness','sports_fitness'], ARRAY['Sports Coaching'], ARRAY['English'], true, NULL::int),
  (18, 0, -8, 'Computer Basics: Files & Attachments', 'The next step after the mouse',
      'For anyone who finished the first computer class. Saving a file, finding it again, and sending it as an email attachment.',
      'RECHARGE Centre, Sembawang', '14:00','17:00', 30, 8, 4, 'skill_enhancement', ARRAY['computer_literacy'], ARRAY['Teaching','Computer Literacy Training','IT Support'], ARRAY['English','Bengali'], true, NULL::int),
  (19, 1, -7, 'GIFTIK Collection & Sorting Drive', 'Sorting day at the warehouse',
      'Unload, sort and pack. This one ran long — the corporate collection was twice the usual size.',
      'Jurong Penjuru Warehouse', '09:00','14:00', 30, 22, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry','Event Planning'], ARRAY['English','Mandarin'], true, NULL::int),
  (20, 0, -6, 'Zumba Fitness Session', 'Music, movement, no experience needed',
      'Now a regular monthly session. Bring water.',
      'Terusan Recreation Centre', '09:00','10:00', 60, 4, 3, 'wellness', ARRAY['health_wellness','sports_fitness'], ARRAY['Sports Coaching','Music / Performing Arts'], ARRAY['English'], true, NULL::int),
  (21, 0, -5, 'English Class: Everyday Situations', 'Practise speaking, not grammar drills',
      'Follow-on class: the doctor, the bank, and asking for help when something at work is not right.',
      'Penjuru Recreation Club', '14:00','16:30', 25, 8, 4, 'skill_enhancement', ARRAY['language_literacy'], ARRAY['Teaching','Translation / Interpretation'], ARRAY['English','Tamil','Bengali'], true, NULL::int),
  (22, 1, -4, 'Back-to-Work Shoe & Uniform Drive', 'Safety boots and work clothes',
      'Safety boots, work trousers and high-visibility vests, collected from three construction firms. Sizes are limited so come early.',
      'Cochrane Lodge II', '10:00','14:00', 180, 16, 4, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry'], ARRAY['English','Tamil','Bengali'], true, NULL::int),
  (23, 0, -3, 'Guided Meditation & Rest', 'A quiet hour',
      'Breathing and guided rest. We have moved it later so people finishing a late shift can still come.',
      'Westlite Woodlands Dormitory', '19:30','20:30', 35, 3, 3, 'wellness', ARRAY['health_wellness'], ARRAY['Counselling'], ARRAY['English','Tamil'], true, NULL::int),
  (24, 0, -2, 'Budgeting for Family Support', 'Planning what you send home',
      'How to plan a month when part of your pay is going home. Bring your remittance receipts if you have them.',
      'RECHARGE Centre, Sembawang', '14:00','16:30', 35, 5, 4, 'skill_enhancement', ARRAY['financial_literacy'], ARRAY['Financial Literacy Coaching','Public Speaking'], ARRAY['English','Tamil','Bengali'], true, 1::int),
  (25, 1, -1, 'Essential Supplies Distribution', 'Toiletries, towels and dry goods',
      'Monthly essentials collection. Please bring your work pass.',
      'Kranji Recreation Centre', '10:00','15:00', 250, 20, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry'], ARRAY['English','Bengali','Burmese'], true, NULL::int),
  (26, 2, 0, 'Health Screening Day', 'Free basic checks',
      'Blood pressure, blood sugar and BMI checks with volunteer nurses. Referrals arranged on the spot where needed.',
      'Soon Lee Recreation Centre', '09:00','13:00', 150, 12, 4, 'wellness', ARRAY['health_wellness'], ARRAY['Nursing / Medical','First Aid / CPR'], ARRAY['English','Tamil','Bengali'], true, NULL::int),

  -- ── Upcoming: 9 published events, weeks +1 .. +9 ─────────────────────────
  (27, 0, 1, 'Digital Safety: Two-Step Login', 'Lock your accounts properly',
      'Setting up two-step login on WhatsApp, your bank app and your email, on your own phone, with someone sitting next to you.',
      'Penjuru Recreation Club', '14:00','16:00', 40, 5, 4, 'skill_enhancement', ARRAY['computer_literacy'], ARRAY['Teaching','IT Support','Computer Literacy Training'], ARRAY['English','Mandarin','Bengali'], true, 2::int),
  (28, 1, 2, 'Pre-Loved Clothes Distribution', 'Free clothing and household items',
      'Clothes, shoes and household items. Please bring your own bag — we are trying to stop using plastic ones.',
      'Soon Lee Recreation Centre', '10:00','15:00', 200, 18, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Event Planning'], ARRAY['English','Tamil'], true, NULL::int),
  (29, 0, 3, 'Morning Yoga & Stretch', 'Gentle stretching for tired bodies',
      'Monthly gentle yoga. Mats provided.',
      'Terusan Recreation Centre', '08:30','09:30', 40, 4, 3, 'wellness', ARRAY['health_wellness','sports_fitness'], ARRAY['Sports Coaching'], ARRAY['English'], true, NULL::int),
  (30, 0, 4, 'Cooking on a Budget Workshop', 'One pot, one hotplate, under $3',
      'Back by request. Three recipes you can cook in a shared kitchen, and a shopping list for the wet market.',
      'Westlite Woodlands Dormitory', '18:00','20:00', 30, 6, 4, 'skill_enhancement', ARRAY['social_activities','arts_creativity'], ARRAY['Cooking','Event Planning'], ARRAY['English','Malay','Bahasa Indonesia'], true, 3::int),
  (31, 1, 5, 'GIFTIK Collection & Sorting Drive', 'Sorting day at the warehouse',
      'Volunteer-only session: unload, sort and pack for the following week''s distribution.',
      'Jurong Penjuru Warehouse', '09:00','14:00', 30, 22, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry','Event Planning'], ARRAY['English','Mandarin'], true, NULL::int),
  (32, 0, 6, 'Zumba Fitness Session', 'Music, movement, no experience needed',
      'An hour of easy dance fitness. Bring water.',
      'Terusan Recreation Centre', '09:00','10:00', 60, 4, 3, 'wellness', ARRAY['health_wellness','sports_fitness'], ARRAY['Sports Coaching','Music / Performing Arts'], ARRAY['English'], true, NULL::int),
  (33, 2, 7, 'Resume & Job Application Workshop', 'Put your experience on paper',
      'Write a one-page resume from scratch, and practise the three questions you always get asked. Volunteers sit one-to-one.',
      'RECHARGE Centre, Sembawang', '14:00','17:00', 30, 8, 4, 'skill_enhancement', ARRAY['language_literacy'], ARRAY['Teaching','Public Speaking','Admin / Data Entry'], ARRAY['English','Tamil','Bengali'], true, 4::int),
  (34, 1, 8, 'Festive Care Pack Distribution', 'Packs for the festive season',
      'Festive packs with two partner companies. Volunteers needed from 8am to pack before the doors open.',
      'Kranji Recreation Centre', '10:00','15:00', 240, 20, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Admin / Data Entry'], ARRAY['English','Bengali','Bahasa Indonesia'], true, NULL::int),
  (35, 2, 9, 'Cricket & Community Sports Morning', 'Bring your team',
      'Informal cricket and sepak takraw, teams formed on the day.',
      'Tuas South Recreation Centre', '08:00','12:00', 80, 6, 4, 'wellness', ARRAY['sports_fitness','social_activities'], ARRAY['Sports Coaching','First Aid / CPR'], ARRAY['English','Tamil'], true, NULL::int),

  -- ── Drafts: being planned, not published yet ─────────────────────────────
  -- The publish workflow (migration_event_publish_workflow.sql) supports this
  -- state; without a draft the operator's draft filter is an empty page.
  (36, 0, 10, 'Excel for Beginners', 'Spreadsheets for work and for home',
      'Draft. Four sessions covering a simple table, adding up a column, and keeping a record of your own hours and pay.',
      'RECHARGE Centre, Sembawang', '14:00','17:00', 25, 6, 4, 'skill_enhancement', ARRAY['computer_literacy'], ARRAY['Teaching','Computer Literacy Training'], ARRAY['English','Mandarin'], false, 5::int),
  (37, 1, 12, 'Year-End Clothes & Bedding Drive', 'Blankets, sheets and warm clothes',
      'Draft — still confirming the warehouse and the collection lorry. Bedding and blankets ahead of the year-end.',
      'Cochrane Lodge II', '10:00','15:00', 200, 20, 5, 'distribution', ARRAY['social_activities'], ARRAY['Driving','Event Planning'], ARRAY['English','Tamil','Bengali'], false, NULL::int)
) AS v(event_id, operator_id, wk, title, subheader, description, location,
       start_t, end_t, max_signups, max_volunteers, volunteer_hours,
       category, interest_tags, skills_needed, languages_needed, is_published, form_id);


-- ============================================================
-- 7. EVENT TASKS  (the Kanban boards)
-- ============================================================
-- Pain point #1 from the nonprofit's own docs — "communication between events
-- interleaves, it is hard to track what is pending" — is what this board
-- answers, so it has to look worked-on rather than freshly generated. Task
-- wording follows the org's real Planning -> Execution -> Post-execution
-- workflow and the actual channels they use (WhatsApp, email, notice boards,
-- giving.sg, Facebook/LinkedIn), same as utils/generateTasks.js.

-- 7a. Live boards on the five near-term upcoming events: a genuine mix of
-- todo / in_progress / done, some assigned to a volunteer, some to the
-- operator, and 2-3 flagged needs_help so the "who can pick this up" flow has
-- something real to work on.
INSERT INTO event_tasks (event_id, title, description, role, status, needs_help, sort_order, assigned_volunteer_id, assigned_to_operator, created_at, updated_at)
VALUES
  -- Event 27 — Digital Safety: Two-Step Login (week +1)
  (27, 'Confirm the computer lab booking', 'Penjuru Recreation Club classroom, confirm by email that the projector and the wifi both work.', 'Venue', 'done', false, 0, NULL, true, pg_temp.ts(-3,'10:00'), pg_temp.ts(-2,'10:00')),
  (27, 'Notify community members', 'WhatsApp broadcast, email list and a notice on the three dormitory boards.', 'Outreach', 'done', false, 1, 6, false, pg_temp.ts(-3,'10:00'), pg_temp.ts(-2,'14:00')),
  (27, 'Open volunteer registration', 'Post the roles on giving.sg and share the link on WhatsApp.', 'Registration', 'done', false, 2, NULL, true, pg_temp.ts(-3,'10:00'), pg_temp.ts(-1,'09:00')),
  (27, 'Prepare the scam-example handout', 'Print the real scam screenshots in English, Tamil and Bengali — one set per table.', 'Content', 'in_progress', false, 3, 4, false, pg_temp.ts(-2,'10:00'), pg_temp.ts(0,'09:00')),
  (27, 'Find a Bengali-speaking helper for the back tables', 'Two of the sign-ups asked for Bengali. We need one more helper who can translate live.', 'Instructor', 'in_progress', true, 4, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(0,'09:00')),
  (27, 'Borrow six spare phones for people without a smartphone', 'Three sign-ups said they do not use a smartphone daily — they need a device to practise on.', 'Equipment', 'todo', true, 5, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (27, 'Set up the sign-in desk and name labels', 'Print the attendance list the evening before.', 'Registration', 'todo', false, 6, 13, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (27, 'Arrange photos on the day', 'One volunteer on photos, consent checked before anyone is in a shot.', 'Media', 'todo', false, 7, 8, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (27, 'Post the recap afterwards', 'Facebook and LinkedIn write-up with the photos, once consent is confirmed.', 'Social Media', 'todo', false, 8, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),

  -- Event 28 — Pre-Loved Clothes Distribution (week +2)
  (28, 'Confirm the collection lorry', 'Transport company to confirm the Friday evening slot by email.', 'Logistics', 'done', false, 0, 5, false, pg_temp.ts(-3,'10:00'), pg_temp.ts(-1,'10:00')),
  (28, 'Confirm warehouse access for the sort', 'Jurong Penjuru, Friday 6pm to 9pm.', 'Logistics', 'done', false, 1, NULL, true, pg_temp.ts(-3,'10:00'), pg_temp.ts(-1,'10:00')),
  (28, 'Notify community members', 'WhatsApp, email and notice boards, plus the Facebook post.', 'Outreach', 'in_progress', false, 2, NULL, true, pg_temp.ts(-2,'10:00'), pg_temp.ts(0,'10:00')),
  (28, 'Sort and size-label the clothes', 'Friday evening at the warehouse. We are short-handed this round.', 'Logistics', 'in_progress', true, 3, 5, false, pg_temp.ts(-2,'10:00'), pg_temp.ts(0,'10:00')),
  (28, 'Source 200 reusable bags', 'We are trying to stop handing out plastic bags — need a sponsor or a bulk supplier.', 'Partnerships', 'todo', true, 4, NULL, false, pg_temp.ts(-2,'10:00'), pg_temp.ts(-2,'10:00')),
  (28, 'Set up the queue and the sign-in desk', 'Two entry points so the queue does not block the road.', 'Registration', 'todo', false, 5, 20, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (28, 'Arrange the water point', 'It will be hot. Water and shade at the queue, not just inside.', 'Catering', 'todo', false, 6, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (28, 'Clean up and return unsold items to store', 'Anything left goes back to the warehouse the same evening.', 'Venue', 'todo', false, 7, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (28, 'Send volunteer acknowledgements', 'WhatsApp thank-you and log the hours the same week.', 'Post-execution', 'todo', false, 8, NULL, true, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),

  -- Event 29 — Morning Yoga & Stretch (week +3)
  (29, 'Book the hall', 'Terusan Recreation Centre, Sunday morning slot, confirmed by email.', 'Venue', 'done', false, 0, NULL, true, pg_temp.ts(-2,'10:00'), pg_temp.ts(-1,'10:00')),
  (29, 'Confirm the yoga teacher', 'Regular teacher volunteer — confirm on WhatsApp two weeks ahead.', 'Instructor', 'done', false, 1, NULL, true, pg_temp.ts(-2,'10:00'), pg_temp.ts(-1,'10:00')),
  (29, 'Notify community members', 'WhatsApp and the dormitory notice boards.', 'Outreach', 'in_progress', false, 2, 6, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(0,'10:00')),
  (29, 'Check the mats and replace the torn ones', 'Six of the mats are splitting. Need replacements or a donor.', 'Equipment', 'todo', true, 3, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (29, 'Set up the sound system', 'Small speaker and a mic — the hall echoes badly without one.', 'Technical', 'todo', false, 4, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (29, 'Arrange water and fruit after the session', 'People come straight from a night shift, most have not eaten.', 'Catering', 'todo', false, 5, 17, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (29, 'Post the recap', 'Short WhatsApp and Facebook post afterwards.', 'Social Media', 'todo', false, 6, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),

  -- Event 30 — Cooking on a Budget Workshop (week +4)
  (30, 'Book the dormitory common kitchen', 'Westlite Woodlands, evening slot. Confirm the hotplates work.', 'Venue', 'done', false, 0, NULL, true, pg_temp.ts(-2,'10:00'), pg_temp.ts(-1,'10:00')),
  (30, 'Finalise the three recipes and the shopping list', 'One pot, one hotplate, no oven, under $3 a head.', 'Content', 'in_progress', false, 1, 9, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(0,'10:00')),
  (30, 'Buy the ingredients at the wet market', 'Morning of the event so nothing spoils.', 'Catering', 'todo', false, 2, 9, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (30, 'Notify community members', 'WhatsApp and notice boards, in English and Bahasa Indonesia.', 'Outreach', 'todo', false, 3, NULL, true, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (30, 'Find two more helpers who can cook alongside', 'Thirty sign-ups and one kitchen — we need helpers on each station.', 'Volunteer', 'todo', true, 4, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (30, 'Print the recipe cards in three languages', 'English, Malay and Bahasa Indonesia, laminated so they survive the kitchen.', 'Content', 'todo', false, 5, 12, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (30, 'Clean the kitchen afterwards', 'Dormitory rule — kitchen must be handed back clean the same night.', 'Venue', 'todo', false, 6, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),

  -- Event 31 — GIFTIK Collection & Sorting Drive (week +5)
  (31, 'Confirm collection points with the three condominiums', 'Email each management office and confirm the pickup window.', 'Partnerships', 'in_progress', false, 0, NULL, true, pg_temp.ts(-1,'10:00'), pg_temp.ts(0,'10:00')),
  (31, 'Book the transport company', 'Two trips, Sunday morning. Waiting on the quote.', 'Logistics', 'in_progress', false, 1, 5, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(0,'10:00')),
  (31, 'Confirm the warehouse holding space', 'Need the bay free from Friday evening.', 'Logistics', 'todo', false, 2, NULL, true, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (31, 'Open volunteer registration', 'Twenty-two volunteer slots on giving.sg, shared to WhatsApp.', 'Registration', 'todo', false, 3, NULL, true, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (31, 'Find a driver for the second lorry trip', 'The transport company can only cover one trip this time.', 'Logistics', 'todo', true, 4, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (31, 'Prepare sorting labels and bins', 'By category and size, same layout as last time.', 'Logistics', 'todo', false, 5, NULL, false, pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00'));

-- 7b. Recent past events (22-26): full boards, everything closed out.
INSERT INTO event_tasks (event_id, title, description, role, status, needs_help, sort_order, assigned_to_operator, created_at, updated_at)
SELECT e.event_id, t.title, t.description, t.role, 'done', false, t.sort_order, (t.sort_order % 3 = 0),
       e.start_ts - INTERVAL '21 days', e.end_ts + INTERVAL '2 days'
FROM events e
CROSS JOIN (VALUES
  ('Initiate team discussion on the event',      'Agree the date, the venue and who is leading, over WhatsApp.', 'Planning',       0),
  ('Book and confirm the venue',                  'Confirm by email and get it in writing.',                      'Venue',          1),
  ('Notify community members',                    'WhatsApp broadcast, email list and the dormitory notice boards.', 'Outreach',    2),
  ('Open volunteer registration',                 'Post the roles on giving.sg and share on WhatsApp.',           'Registration',   3),
  ('Confirm logistics and equipment',             'Transport, tables, and anything that has to be borrowed.',     'Logistics',      4),
  ('Run the sign-in desk on the day',             'Attendance marked as people arrive, not afterwards.',          'Registration',   5),
  ('Capture photos',                              'Consent checked before anyone is photographed.',               'Media',          6),
  ('Send volunteer acknowledgements and log hours','WhatsApp thank-you, hours logged the same week.',              'Post-execution', 7)
) AS t(title, description, role, sort_order)
WHERE e.event_id BETWEEN 22 AND 26;

-- 7c. Older past events (1-21): a light closed-out board. Enough that no event
-- in the archive opens onto an empty Kanban, without 21 hand-written boards.
INSERT INTO event_tasks (event_id, title, description, role, status, needs_help, sort_order, assigned_to_operator, created_at, updated_at)
SELECT e.event_id, t.title, t.description, t.role, 'done', false, t.sort_order, (t.sort_order = 0),
       e.start_ts - INTERVAL '18 days', e.end_ts + INTERVAL '2 days'
FROM events e
CROSS JOIN (VALUES
  ('Confirm venue and date',        'Booked and confirmed by email.',                          'Venue',          0),
  ('Notify community members',      'WhatsApp, email and notice boards.',                      'Outreach',       1),
  ('Confirm volunteers and roles',  'Roles assigned and confirmed on WhatsApp the week before.','Volunteer',      2),
  ('Wrap up and log hours',         'Venue cleared, volunteer hours logged, thank-yous sent.', 'Post-execution', 3)
) AS t(title, description, role, sort_order)
WHERE e.event_id BETWEEN 1 AND 21;

-- 7d. Volunteers putting their hand up for the tasks flagged needs_help.
-- This table is 0 rows in the current database, so the feature has never had
-- anything to show.
INSERT INTO task_interests (task_id, volunteer_id, created_at)
SELECT t.task_id, v.volunteer_id, pg_temp.ts(0, '11:00')
FROM event_tasks t
JOIN (VALUES (4),(6),(8),(16),(20)) AS v(volunteer_id) ON true
WHERE t.needs_help
  AND t.event_id IN (27, 28, 29)
  AND (t.task_id + v.volunteer_id) % 3 = 0;


-- ============================================================
-- 8. REGISTRATIONS
-- ============================================================
-- Inserted as bare (beneficiary_id, event_id) pairs; the timestamps, attendance
-- and consent flags are all filled in by one UPDATE at the end of this section,
-- derived from the event. Doing it that way keeps ~380 rows consistent instead
-- of hand-typing four columns per row and getting one of them wrong.

-- 8a. The twelve login personas — hand-written, so each demo account's story
-- is exactly what the SPEC says it is.
INSERT INTO registrations (beneficiary_id, event_id)
SELECT * FROM (VALUES
  -- Aminul (0): the long-running computer-literacy learner
  (0,3),(0,6),(0,9),(0,12),(0,18),(0,21),(0,24),(0,2),(0,11),(0,26),(0,27),
  -- Rahim (3): English classes
  (3,6),(3,21),(3,27),(3,29),
  -- Kumar (4): finance first, then computers
  (4,9),(4,24),(4,15),(4,30),(4,3),
  -- Maung (5): digital safety
  (5,12),(5,27),(5,18),
  -- Nurul (6): cooking + wellness
  (6,15),(6,30),(6,5),(6,17),(6,20),(6,2),
  -- Hasan (7): just started
  (7,18),(7,27),
  -- Sunil (8): finished English, moving to finance
  (8,6),(8,21),(8,9),(8,24),
  -- Miguel (9): distribution only, every single one
  (9,1),(9,4),(9,7),(9,10),(9,13),(9,16),(9,19),(9,22),(9,25),(9,28),
  -- Zaw (10): digital safety
  (10,12),(10,27),
  -- Ravi (11): the star learner
  (11,3),(11,18),(11,9),(11,24),(11,33),
  -- Siti (12): wellness only, every single one
  (12,2),(12,5),(12,8),(12,11),(12,14),(12,17),(12,20),(12,23),(12,26),(12,29),
  -- Arjun (13): onboarded this week, one upcoming event, no history
  (13,27)
) AS v(beneficiary_id, event_id)
ON CONFLICT DO NOTHING;

-- 8b. Background members, filled in deterministically.
--
-- Turnout is scaled to the event's own capacity rather than being a flat
-- percentage: a 250-place distribution drive and a 25-place computer class do
-- not draw the same crowd, and a flat rule makes the big events look abandoned
-- while overfilling the small ones. Upcoming events get ~45% of the equivalent
-- past fill, because they are still filling — that is what makes the capacity
-- bar on the browse page read as "filling up" rather than "done".
INSERT INTO registrations (beneficiary_id, event_id)
SELECT b.beneficiary_id, e.event_id
FROM beneficiaries b
CROSS JOIN events e
WHERE b.beneficiary_id >= 20
  AND e.is_published
  AND ((b.beneficiary_id * 17 + e.event_id * 11) % 100)
      < LEAST(88, GREATEST(10, e.max_signups / 3))
        * (CASE WHEN e.completed_at IS NULL THEN 0.45 ELSE 1 END)
ON CONFLICT DO NOTHING;

-- 8c. One pass to make every registration internally consistent with its event.
-- ~15% of past attendees are marked absent: the attendance screen needs no-shows
-- to be worth opening, and the badge engine's streak-freeze logic needs them to
-- have anything to freeze.
UPDATE registrations r SET
  registered_at      = e.start_ts - INTERVAL '11 days'
                       + ((r.beneficiary_id * 7 + r.event_id) % 9) * INTERVAL '1 day',
  present            = (e.completed_at IS NOT NULL)
                       AND ((r.beneficiary_id * 13 + r.event_id * 7) % 100) >= 15,
  attendance_updated = CASE WHEN e.completed_at IS NOT NULL
                            THEN (e.start_ts + INTERVAL '2 hours') AT TIME ZONE 'Asia/Singapore' END,
  photo_consent      = ((r.beneficiary_id * 5 + r.event_id) % 10) < 7
FROM events e
WHERE e.event_id = r.event_id;


-- ============================================================
-- 9. FORM SUBMISSIONS
-- ============================================================
-- id is derived (beneficiary_id * 1000 + event_id) purely so registrations can
-- point back at the right submission without a second round-trip. The sequence
-- is reset past the max at the end of the file.
INSERT INTO form_submissions (id, form_id, answers, created_at) OVERRIDING SYSTEM VALUE
SELECT
  r.beneficiary_id * 1000 + r.event_id,
  e.form_id,
  CASE e.form_id
    -- multi_select answers are built with CASE rather than by indexing a
    -- nested ARRAY[ARRAY[...]] — Postgres multidimensional arrays require every
    -- inner array to be the same length, and these deliberately are not.
    WHEN 1 THEN jsonb_build_object(
      'experience_with_money_management', (ARRAY['I am just starting','I keep some track','I budget every month'])[(r.beneficiary_id % 3) + 1],
      'topics_you_want_covered', CASE r.beneficiary_id % 3
                                   WHEN 0 THEN to_jsonb(ARRAY['Saving','Sending money home'])
                                   WHEN 1 THEN to_jsonb(ARRAY['Avoiding debt'])
                                   ELSE        to_jsonb(ARRAY['Saving','Bank accounts','Insurance']) END,
      'anything_we_should_know',          (ARRAY['I finish work at 6pm, I may be a bit late.','','I read English slowly, please go slow.'])[(r.beneficiary_id % 3) + 1])
    WHEN 2 THEN jsonb_build_object(
      'do_you_use_a_smartphone', (ARRAY['Yes','Yes','Sometimes','No'])[(r.beneficiary_id % 4) + 1],
      'preferred_language',      (ARRAY['English','Tamil','Bengali','Mandarin'])[(r.beneficiary_id % 4) + 1],
      'what_worries_you_most',   (ARRAY['I got a message saying my parcel is stuck.','Somebody called and said they were the police.','I am afraid of losing my bank app.',''])[(r.beneficiary_id % 4) + 1])
    WHEN 3 THEN jsonb_build_object(
      'cooking_experience',   (ARRAY['Never','Once or twice a week','Most days'])[(r.beneficiary_id % 3) + 1],
      'dietary_restrictions', CASE r.beneficiary_id % 4
                                WHEN 0 THEN to_jsonb(ARRAY['Halal'])
                                WHEN 1 THEN to_jsonb(ARRAY['No beef'])
                                WHEN 2 THEN to_jsonb(ARRAY['Vegetarian','No pork'])
                                ELSE        to_jsonb(ARRAY['None']) END,
      'kitchen_access',       (ARRAY['Yes, shared','Yes, shared','No'])[(r.beneficiary_id % 3) + 1])
    WHEN 4 THEN jsonb_build_object(
      'current_work',     (ARRAY['Construction, general worker','Cleaning','Shipyard, welder','Landscaping'])[(r.beneficiary_id % 4) + 1],
      'do_you_have_a_cv', (ARRAY['No','No','I am not sure','Yes'])[(r.beneficiary_id % 4) + 1],
      'role_you_want',    (ARRAY['Supervisor','Office or admin work','Safety coordinator','Anything with a computer'])[(r.beneficiary_id % 4) + 1])
    ELSE jsonb_build_object(
      'excel_level', (ARRAY['Never','A little','Fairly often'])[(r.beneficiary_id % 3) + 1],
      'goal',        'I want to keep a record of my own hours and pay.')
  END,
  r.registered_at
FROM registrations r
JOIN events e ON e.event_id = r.event_id
WHERE e.form_id IS NOT NULL;

UPDATE registrations r
SET response_id = r.beneficiary_id * 1000 + r.event_id
FROM events e
WHERE e.event_id = r.event_id AND e.form_id IS NOT NULL;


-- ============================================================
-- 10. VOLUNTEER ASSIGNMENTS
-- ============================================================
-- Same pattern as registrations: pairs first, status and timestamps derived
-- afterwards. The per-volunteer event lists below are what produce the badge
-- outcomes described in the SPEC — badges themselves are NOT seeded, because
-- backend/models/volunteer/badges.model.js computes and persists them on first
-- read. Getting the SHAPE of the history right is the whole job:
--   Alice   weeks -25..-14 and -11..-1  -> a 12-week run, so streak_12w
--   Chandra a 9-week gap mid-history    -> welcome_back
--   Jocelyn one single shift            -> first_event only

-- 10a. Login volunteers, past events (event_id = week + 26)
INSERT INTO volunteer_assignments (volunteer_id, event_id)
SELECT * FROM (VALUES
  -- Alice (4): 23 shifts with one deliberate two-week gap
  (4,1),(4,2),(4,3),(4,4),(4,5),(4,6),(4,7),(4,8),(4,9),(4,10),(4,11),(4,12),
  (4,15),(4,16),(4,17),(4,18),(4,19),(4,20),(4,21),(4,22),(4,23),(4,24),(4,25),
  -- Ben (5): every distribution drive, plus the skill sessions he drives for
  (5,1),(5,4),(5,7),(5,10),(5,13),(5,16),(5,19),(5,22),(5,25),
  (5,3),(5,6),(5,9),(5,12),(5,15),(5,18),(5,21),
  -- Chandra (6): active early, nine-week gap, then back
  (6,1),(6,3),(6,5),(6,7),(6,9),
  (6,18),(6,20),(6,21),(6,22),(6,24),(6,26),
  -- Divya (7): the health and sports events
  (7,11),(7,13),(7,14),(7,16),(7,17),(7,19),(7,20),(7,23),(7,26),
  -- Ethan (8): photography
  (8,12),(8,15),(8,18),(8,19),(8,21),(8,22),(8,24),(8,25),
  -- Farah (9): cooking and the community meals
  (9,15),(9,17),(9,20),(9,22),(9,23),(9,25),(9,26),
  -- Gerald (10): finance sessions only
  (10,9),(10,12),(10,18),(10,21),(10,24),
  -- Hui Shan (11): sports mornings
  (11,20),(11,23),(11,26),
  -- Irfan (12): recent joiner
  (12,22),(12,25),
  -- Jocelyn (13): one shift so far
  (13,26)
) AS v(volunteer_id, event_id)
ON CONFLICT DO NOTHING;

-- 10b. Background volunteers — scaled to how many the event actually asked for,
-- so a drive that needs 20 hands shows close to 20 and a yoga session that needs
-- 4 does not show 20. Upcoming events are left deliberately short of their
-- target: that gap is the whole reason the operator's "needs help" view exists.
INSERT INTO volunteer_assignments (volunteer_id, event_id)
SELECT v.volunteer_id, e.event_id
FROM volunteers v
CROSS JOIN events e
WHERE v.volunteer_id >= 14
  AND e.is_published
  AND ((v.volunteer_id * 13 + e.event_id * 5) % 100)
      < LEAST(60, GREATEST(6, e.max_volunteers * 2))
        * (CASE WHEN e.completed_at IS NULL THEN 0.6 ELSE 1 END)
ON CONFLICT DO NOTHING;

-- 10c. Upcoming events — confirmed shifts, plus two still pending so the
-- operator has something actually waiting on them.
INSERT INTO volunteer_assignments (volunteer_id, event_id)
SELECT * FROM (VALUES
  (4,27),(4,30),(4,33),(6,27),(8,27),(13,27),(16,27),
  (5,28),(5,31),(9,28),(15,28),(20,28),(19,31),(21,31),
  (7,29),(11,29),(17,29),(11,32),(18,32),
  (9,30),(12,30),(17,30),
  (4,34),(5,34),(14,33),(21,33),(15,34),(20,34),
  (7,35),(11,35),(18,35)
) AS v(volunteer_id, event_id)
ON CONFLICT DO NOTHING;

-- 10d. Derive status, role and timestamps from the event.
UPDATE volunteer_assignments va SET
  status = CASE WHEN e.completed_at IS NOT NULL THEN 'completed' ELSE 'confirmed' END,
  role = CASE e.category
    WHEN 'distribution'      THEN (ARRAY['Packing Helper','Logistics Support','Driver','Registration Desk','Team Lead'])[((va.volunteer_id + va.event_id) % 5) + 1]
    WHEN 'wellness'          THEN (ARRAY['Session Facilitator','First Aid Support','Registration Desk','Photographer'])[((va.volunteer_id + va.event_id) % 4) + 1]
    ELSE                          (ARRAY['Course Assistant','Instructor Support','Translator','Registration Desk'])[((va.volunteer_id + va.event_id) % 4) + 1]
  END,
  assigned_at   = e.start_ts - INTERVAL '14 days',
  updated_at    = COALESCE(e.completed_at, e.start_ts - INTERVAL '10 days'),
  photo_consent = ((va.volunteer_id * 3 + va.event_id) % 10) < 8
FROM events e
WHERE e.event_id = va.event_id;

-- Two volunteers who have signed up but not been confirmed yet.
UPDATE volunteer_assignments SET status = 'pending'
WHERE (volunteer_id, event_id) IN ((13, 27), (12, 30));

-- The deterministic background-roster fill above is intentionally approximate,
-- while the hand-written persona assignments are exact. Cap confirmed/completed
-- assignments to each event's advertised volunteer capacity so the UI never
-- shows impossible states such as "5 / 4 volunteers". Prefer retaining login
-- personas; only generated background assignments are trimmed when possible.
WITH persona_requirements AS (
  SELECT event_id, count(*)::int AS required_slots
  FROM volunteer_assignments
  WHERE volunteer_id < 14
    AND status IN ('confirmed', 'completed')
  GROUP BY event_id
)
UPDATE events e
SET max_volunteers = GREATEST(e.max_volunteers, p.required_slots)
FROM persona_requirements p
WHERE e.event_id = p.event_id;

WITH ranked AS (
  SELECT va.assignment_id,
         e.max_volunteers,
         row_number() OVER (
           PARTITION BY va.event_id
           ORDER BY (va.volunteer_id < 14) DESC, va.volunteer_id
         ) AS position
  FROM volunteer_assignments va
  JOIN events e ON e.event_id = va.event_id
  WHERE va.status IN ('confirmed', 'completed')
)
DELETE FROM volunteer_assignments va
USING ranked r
WHERE va.assignment_id = r.assignment_id
  AND r.position > r.max_volunteers;


-- ============================================================
-- 11. VOLUNTEER HOURS  (certificates)
-- ============================================================
-- The hours milestone badges read this table, not volunteer_assignments, so
-- every completed shift needs a row here or the hours totals come out at zero.
INSERT INTO certificates (volunteer_id, event_id, hours, issued_at)
SELECT va.volunteer_id, va.event_id, e.volunteer_hours, e.end_ts + INTERVAL '2 days'
FROM volunteer_assignments va
JOIN events e ON e.event_id = va.event_id
WHERE va.status = 'completed';


-- ============================================================
-- 12. BENEFICIARY LEARNING & CERTIFICATES
-- ============================================================
-- Course tracks in the (preserved) courses table:
--   computer_literacy 34,35,36 · language_literacy 37,38,39
--   financial_literacy 40,41,42 · digital_safety 43,44,45 · cooking_basics 46,47,48

INSERT INTO beneficiary_course_progress (beneficiary_id, course_id, completed_at)
SELECT v.b, v.c, pg_temp.ts(v.wk, '21:00') FROM (VALUES
  -- Aminul: finished computer literacy, now starting digital safety
  (0,34,-14),(0,35,-11),(0,36,-7),(0,43,-2),
  -- Rahim: two of three English lessons
  (3,37,-9),(3,38,-4),
  -- Kumar: finance done, computers in progress
  (4,40,-16),(4,41,-13),(4,42,-10),(4,34,-5),(4,35,-2),
  -- Maung: digital safety complete
  (5,43,-12),(5,44,-9),(5,45,-6),
  -- Nurul: cooking complete
  (6,46,-11),(6,47,-8),(6,48,-5),
  -- Hasan: just started
  (7,34,-3),
  -- Sunil: English done, finance started
  (8,37,-15),(8,38,-12),(8,39,-9),(8,40,-3),
  -- Zaw: two of three
  (10,43,-6),(10,44,-2),
  -- Ravi: two full tracks
  (11,34,-22),(11,35,-20),(11,36,-18),(11,40,-12),(11,41,-9),(11,42,-6),
  -- A few background members so the operator's course view is not just personas
  (20,34,-8),(20,35,-4),(21,37,-7),(22,40,-6),(22,41,-3),(23,46,-5)
) AS v(b, c, wk);

INSERT INTO beneficiary_course_personal_notes (beneficiary_id, course_id, content, updated_at) VALUES
  (0,  34, E'• Input device = you put information IN. Mouse, keyboard.\n• Output device = computer shows you something. Screen, printer.\n• CPU is the brain of the computer.\n• Ask helper again about what RAM means.', pg_temp.ts(-14,'21:30')),
  (0,  36, E'• A folder is like a paper folder, you put files inside.\n• Double click to open, single click to select.\n• My work forms are saved in Documents.', pg_temp.ts(-7,'21:30')),
  (0,  43, E'• If the message makes you feel hurry — it is probably a scam.\n• Real bank will never ask password by SMS.\n• Check the sender address carefully, one letter is often changed.', pg_temp.ts(-2,'21:30')),
  (4,  40, E'• Write down every dollar for one week first, then make the budget.\n• Remittance fee 3% = about $45 a year for me. Worth comparing.\n• Save first, spend after. Not the other way.', pg_temp.ts(-16,'21:30')),
  (6,  46, E'• Crack 4 eggs, beat with a little salt.\n• Day-old rice is better than fresh — less wet.\n• Cook egg first, take out, then rice, then put egg back.', pg_temp.ts(-11,'21:30')),
  (8,  39, E'• Speak slowly is fine. Better slow and correct.\n• "Could you repeat that please" — use this, do not just nod.\n• Practise with Chandra every Sunday.', pg_temp.ts(-9,'21:30')),
  (10, 43, E'• Two-factor = second lock on the door.\n• Never share the 6 digit code. Nobody real will ask for it.', pg_temp.ts(-6,'21:30')),
  (11, 42, E'• Budget = plan for the money before it arrives.\n• Emergency fund first, then save for the house at home.\n• Review the budget every month, it changes.', pg_temp.ts(-6,'21:30'));

-- Track certificates: kind='track' requires track IS NOT NULL and event_id IS NULL
-- (there is a CHECK constraint enforcing exactly that).
INSERT INTO beneficiary_certificates (beneficiary_id, kind, track, title, subtitle, context_json, completed_on, issued_at)
SELECT v.b, 'track', v.track, 'Certificate of Completion', v.label,
       jsonb_build_object('skills', '[]'::jsonb, 'lesson_count', 3, 'lesson_titles',
         (SELECT jsonb_agg(c.title ORDER BY c.order_in_track) FROM courses c WHERE c.track = v.track)),
       (pg_temp.sun0() + v.wk * 7),
       pg_temp.ts(v.wk, '21:00')
FROM (VALUES
  (0,  'computer_literacy',  'Computer literacy',  -7),
  (4,  'financial_literacy', 'Financial literacy', -10),
  (5,  'digital_safety',     'Digital safety',     -6),
  (6,  'cooking_basics',     'Cooking basics',     -5),
  (8,  'language_literacy',  'Language literacy',  -9),
  (11, 'computer_literacy',  'Computer literacy',  -18),
  (11, 'financial_literacy', 'Financial literacy', -6)
) AS v(b, track, label, wk);

-- Event certificates: kind='event' requires track IS NULL. Issued to everyone
-- who actually turned up to the three most recent completed events.
INSERT INTO beneficiary_certificates (beneficiary_id, kind, event_id, title, subtitle, context_json, completed_on, issued_at)
SELECT r.beneficiary_id, 'event', e.event_id, 'Certificate of Participation', e.title,
       jsonb_build_object('location', e.location, 'organiser', o.name,
                          'event_date', to_char(e.start_ts AT TIME ZONE 'Asia/Singapore', 'YYYY-MM-DD')),
       (e.start_ts AT TIME ZONE 'Asia/Singapore')::date,
       e.end_ts + INTERVAL '3 days'
FROM registrations r
JOIN events e    ON e.event_id = r.event_id
JOIN operators o ON o.operator_id = e.operator_id
WHERE r.present AND e.event_id IN (24, 25, 26);


-- ============================================================
-- 13. ANNOUNCEMENTS
-- ============================================================
-- Spread across the six months rather than clustered, and covering all four
-- announcement_type_enum values and all four audiences, so the operator's
-- announcement history and every role's inbox have something in them.
INSERT INTO announcements (announcement_id, operator_id, event_id, title, description, type, audience, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 0, NULL, 'Welcome to Passion To Serve',
      'Welcome! You can browse everything we have coming up and sign up for whatever you like — it is all free. You can also learn at your own pace in the Courses section, in your own language. If you are not sure where to start, tell us your goal in your profile and we will suggest a route.',
      'update', 'all_beneficiaries', pg_temp.ts(-25,'09:00'), pg_temp.ts(-25,'09:00')),
  (2, 0, NULL, 'Welcome, volunteers',
      'Thank you for signing up. Fill in your skills, languages and availability in your profile — that is what we use to match you to the roles that actually need you. Your hours are logged automatically after each shift, and your certificate unlocks once you pass the threshold.',
      'update', 'all_volunteers', pg_temp.ts(-25,'09:30'), pg_temp.ts(-25,'09:30')),
  (3, 1, 10, 'New: Essential Supplies Distribution',
      'Essential Supplies Distribution is now open for sign-ups. Toiletries, towels and dry goods, one pack per person. Where: Kranji Recreation Centre. Please bring your work pass.',
      'new_event', 'all_beneficiaries', pg_temp.ts(-19,'10:00'), pg_temp.ts(-19,'10:00')),
  (4, 2, 14, 'Cricket morning cancelled — wet weather',
      'Sorry, the cricket and sports morning is cancelled because of the weather warning. The field is unusable. We will run it again next month and everyone signed up will be told first.',
      'cancelled', 'event_participants', pg_temp.ts(-12,'07:00'), pg_temp.ts(-12,'07:00')),
  (5, 0, 15, 'New: Cooking on a Budget Workshop',
      'Cooking on a Budget is open for sign-ups. One pot, one hotplate, under $3 a head — three recipes you can actually cook in a shared kitchen. Where: Westlite Woodlands. Places are limited to 30.',
      'new_event', 'all_beneficiaries', pg_temp.ts(-13,'10:00'), pg_temp.ts(-13,'10:00')),
  (6, 0, NULL, 'Volunteer hours are now showing on your profile',
      'Your logged hours and the badges you have earned are now on your profile page. If a shift you did is missing, tell us and we will add it.',
      'update', 'all_volunteers', pg_temp.ts(-10,'11:00'), pg_temp.ts(-10,'11:00')),
  (7, 1, 22, 'New: Back-to-Work Shoe & Uniform Drive',
      'Safety boots, work trousers and high-visibility vests, collected from three construction firms. Sizes are limited so please come early. Where: Cochrane Lodge II.',
      'new_event', 'all_beneficiaries', pg_temp.ts(-7,'10:00'), pg_temp.ts(-7,'10:00')),
  (8, 0, 24, 'Your certificate for Budgeting for Family Support',
      'Thank you for coming to the budgeting workshop. Your Certificate of Participation is ready — you can view and print it from your profile at any time.',
      'update', 'event_attendees', pg_temp.ts(-1,'12:00'), pg_temp.ts(-1,'12:00')),
  (9, 2, 26, 'Your certificate for Health Screening Day',
      'Thank you for coming to the health screening. Your Certificate of Participation is ready in your profile. If the nurse asked you to follow up at a clinic, please do not leave it.',
      'update', 'event_attendees', pg_temp.ts(0,'15:00'), pg_temp.ts(0,'15:00')),
  (10, 0, 27, 'New: Digital Safety — Two-Factor Authentication',
      'Two-Factor Authentication is now open for sign-ups. We will set up two-step login on your own phone, for WhatsApp, your bank app and your email, with someone sitting next to you. Where: Penjuru Recreation Club.',
      'new_event', 'all_beneficiaries', pg_temp.ts(-1,'10:00'), pg_temp.ts(-1,'10:00')),
  (11, 1, 28, 'New: Pre-Loved Clothes Distribution',
      'Pre-Loved Clothes Distribution is open for sign-ups. Clothes, shoes and household items. Please bring your own bag — we are trying to stop handing out plastic ones. Where: Soon Lee Recreation Centre.',
      'new_event', 'all_beneficiaries', pg_temp.ts(0,'10:00'), pg_temp.ts(0,'10:00')),
  (12, 0, 29, 'Yoga session moved to a later start',
      'The Morning Yoga & Stretch session will now start at 9.30am instead of 8.30am, so people finishing a night shift can still make it. Same place, same day.',
      'rescheduled', 'event_participants', pg_temp.ts(0,'16:00'), pg_temp.ts(0,'16:00')),
  (13, 2, 33, 'New: Resume & Job Application Workshop',
      'Write a one-page resume from scratch, and practise the three questions you always get asked. Volunteers sit with you one-to-one. Where: RECHARGE Centre, Sembawang.',
      'new_event', 'all_beneficiaries', pg_temp.ts(0,'17:00'), pg_temp.ts(0,'17:00')),
  (14, 0, NULL, 'Roles open for the next three events',
      'We need a Bengali-speaking helper for the digital safety session, a second driver for the collection drive, and two helpers who can cook alongside at the budget cooking workshop. Have a look at the opportunities page — the match score tells you which one fits you best.',
      'update', 'all_volunteers', pg_temp.ts(0,'18:00'), pg_temp.ts(0,'18:00'));

-- Reads cover ~60% of recipients on purpose — some unread counts should be
-- non-zero, otherwise the notification badge never appears in the demo.
INSERT INTO announcement_reads (announcement_id, recipient_role, recipient_id, read_at)
SELECT a.announcement_id, 'beneficiary', b.beneficiary_id, a.created_at + INTERVAL '2 days'
FROM announcements a
CROSS JOIN beneficiaries b
WHERE a.audience IN ('all_beneficiaries', 'event_attendees')
  AND b.created_at < a.created_at
  AND ((a.announcement_id * 7 + b.beneficiary_id * 3) % 10) < 6
ON CONFLICT DO NOTHING;

INSERT INTO announcement_reads (announcement_id, recipient_role, recipient_id, read_at)
SELECT a.announcement_id, 'volunteer', v.volunteer_id, a.created_at + INTERVAL '1 day'
FROM announcements a
CROSS JOIN volunteers v
WHERE a.audience = 'all_volunteers'
  AND v.created_at < a.created_at
  AND ((a.announcement_id * 5 + v.volunteer_id * 3) % 10) < 6
ON CONFLICT DO NOTHING;

-- WhatsApp blasts that went out with some of the announcements. Twilio is
-- fire-and-forget and no-ops without credentials (helpers/whatsapp.js), so
-- 'skipped' is a real state this log records, not an error.
INSERT INTO broadcast_log (event_id, segment, content, status, retry_count, created_at, updated_at) VALUES
  (14, 'event_participants', 'Sorry, the cricket and sports morning is cancelled because of the weather warning.', 'sent',    0, pg_temp.ts(-12,'07:01'), pg_temp.ts(-12,'07:01')),
  (22, 'all_beneficiaries',  'Back-to-Work Shoe & Uniform Drive is open for sign-ups. Sizes limited, please come early.', 'sent', 0, pg_temp.ts(-7,'10:01'),  pg_temp.ts(-7,'10:01')),
  (27, 'all_beneficiaries',  'Digital Safety — Two-Factor Authentication is now open for sign-ups.',                'sent',    0, pg_temp.ts(-1,'10:01'),  pg_temp.ts(-1,'10:01')),
  (29, 'event_participants', 'The yoga session will now start at 9.30am instead of 8.30am. Same place, same day.',  'sent',    1, pg_temp.ts(0,'16:01'),   pg_temp.ts(0,'16:02')),
  (33, 'all_beneficiaries',  'Resume & Job Application Workshop is open for sign-ups.',                             'skipped', 0, pg_temp.ts(0,'17:01'),   pg_temp.ts(0,'17:01'));


-- ============================================================
-- 14. EVENT PHOTOS & BLOGS
-- ============================================================
-- Reuses the four images already public in the uploads bucket. Explicit
-- photo_ids because event_blogs.hero_photo_id points at them.
--
-- One photo has consent_ok = false and one is excluded_by_operator, so the
-- consent moderation UI has something to actually moderate — with everything
-- consented the reviewer screen looks like a no-op.
INSERT INTO event_photos (photo_id, event_id, url, caption, uploader_role, uploader_id, consent_ok, subject_consent_attested, excluded_by_operator, created_at) OVERRIDING SYSTEM VALUE
SELECT v.photo_id, v.event_id,
       'https://kyvhmefewirciqfaytjd.supabase.co/storage/v1/object/public/uploads/CTG_Pic' || v.pic || '.jpg',
       v.caption, v.uploader_role, v.uploader_id, v.consent_ok, v.consent_ok, v.excluded,
       (SELECT e.end_ts + INTERVAL '4 hours' FROM events e WHERE e.event_id = v.event_id)
FROM (VALUES
  (1,  19, 1, 'The lorry arriving at the warehouse',            'volunteer',   5,    true,  false),
  (2,  19, 2, 'Sorting by size before the packing started',      'volunteer',   8,    true,  false),
  (3,  19, 3, 'Everyone heading off with their bags',            'volunteer',   8,    true,  false),
  (4,  19, 4, 'Sharing a meal once the packing was done',        'beneficiary', 9,    true,  false),
  (5,  22, 1, 'Boots laid out by size',                          'volunteer',   8,    true,  false),
  (6,  22, 2, 'The queue before the doors opened',               'volunteer',   19,   true,  false),
  (7,  22, 3, 'Trying on a pair that finally fit',               'beneficiary', 9,    false, false),
  (8,  22, 4, 'Packing up at the end of the day',                'operator',    1,    true,  false),
  (9,  25, 1, 'Volunteers loading the tables',                   'volunteer',   5,    true,  false),
  (10, 25, 2, 'Handing out the packed bags',                     'volunteer',   8,    true,  false),
  (11, 25, 3, 'The registration desk at the entrance',           'volunteer',   20,   true,  false),
  (12, 25, 4, 'A group photo before everyone left',              'beneficiary', 12,   true,  true),
  (13, 26, 1, 'Blood pressure checks in the front hall',         'volunteer',   7,    true,  false),
  (14, 26, 2, 'Waiting area, well ahead of opening time',        'operator',    2,    true,  false),
  (15, 26, 3, 'Explaining the results one to one',               'volunteer',   18,   true,  false),
  (16, 26, 4, 'The nurses at the end of a long morning',         'volunteer',   7,    true,  false)
) AS v(photo_id, event_id, pic, caption, uploader_role, uploader_id, consent_ok, excluded);

-- The public blog is the thinnest page in the app with three posts, and it is
-- the first thing a judge sees without logging in. body follows the existing
-- [{heading, paragraphs[]}] shape. published_at MUST be NULL on the draft —
-- there is a CHECK constraint tying the two together.
INSERT INTO event_blogs (blog_id, event_id, operator_id, title, intro, body, closing, hero_photo_id, status, ai_generated, ai_model, edited_by_operator, published_at, created_at, updated_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 19, 2, 'Twice the lorry, twice the hands',
     'The corporate collection came in at double the usual size, which is a good problem right up until you have to sort it. Twenty-two volunteers turned up and the warehouse was clear by two.',
     '[{"heading":"An unexpectedly full lorry","paragraphs":["The collection had come from three condominiums instead of the usual one, and the lorry was full to the door. The first hour was just unloading — a chain of people passing boxes down from the tailgate, with somebody counting out loud so nothing went missing.","Nobody had planned for that volume, so the sorting tables were rearranged on the spot. It worked better than the usual layout, and we have kept it since."]},{"heading":"Sorting, sizing, packing","paragraphs":["Everything gets sorted twice: once by category, then again by size. It sounds slow and it is, but it is the difference between somebody finding trousers that fit and somebody going home with a bag they cannot use.","Two of our regular volunteers have done this enough times that they now run the sizing table themselves, and they trained the four people who joined for the first time."]},{"heading":"Done by two","paragraphs":["The warehouse was clear, labelled and stacked for the following week by early afternoon. Lunch was late and nobody minded."]}]'::jsonb,
     'The packed bags went out at the distribution the following Sunday. Thank you to everyone who spent their morning in a warehouse.',
     1, 'published', true, 'gpt-4o-mini', true, pg_temp.ts(-6,'11:00'), pg_temp.ts(-7,'18:00'), pg_temp.ts(-6,'11:00')),

  (2, 22, 2, 'Boots that fit, and what that is worth',
     'Three construction firms cleared out their unissued safety gear and sent it our way. Six hours later almost all of it had gone to somebody who needed it for work on Monday.',
     '[{"heading":"Why boots, specifically","paragraphs":["Safety boots are expensive and they wear out fast. If your boots have split, you either buy a new pair out of your own pay or you go to work in something that will not pass a site check. Neither is a good option.","So when three firms offered their unissued stock, we took all of it."]},{"heading":"Sizes are the whole problem","paragraphs":["A donation drive is easy. Matching two hundred people to the right size is not. Volunteers laid everything out by size before the doors opened, which turned a scrum into a queue that actually moved.","We still ran out of the common sizes by midday. That is worth planning around next time rather than apologising for."]},{"heading":"What people took home","paragraphs":["Boots, work trousers and high-visibility vests, and a fair number of people came back to help pack up at the end without being asked."]}]'::jsonb,
     'If your company is clearing unissued safety gear, we will take it. Get in touch through the contact page.',
     5, 'published', true, 'gpt-4o-mini', false, pg_temp.ts(-3,'11:00'), pg_temp.ts(-4,'18:00'), pg_temp.ts(-3,'11:00')),

  (3, 25, 1, 'A quieter Sunday, and that is fine too',
     'The monthly essentials distribution does not make for a dramatic write-up. It runs, people come, everybody leaves with what they came for. That is the point of it.',
     '[{"heading":"The routine that works","paragraphs":["Doors at ten, sign-in desk at the entrance, one pack per person, work pass checked against the list. The whole thing is deliberately boring, because the month it stops being boring is the month somebody goes home empty-handed.","The volunteers who run the registration desk have done it enough times that the queue never backs up onto the road any more."]},{"heading":"Small changes from last month","paragraphs":["We moved the water point outside to the queue rather than inside the hall. Obvious in hindsight — the people who need it most are the ones standing in the sun.","We also started handing over the leftover stock to the warehouse the same evening instead of the following week, which freed up the storage bay."]}]'::jsonb,
     'Next essentials distribution is in a fortnight. Same place, same time, bring your work pass.',
     9, 'published', true, 'gpt-4o-mini', false, pg_temp.ts(0,'11:00'), pg_temp.ts(-1,'18:00'), pg_temp.ts(0,'11:00')),

  -- Draft: status='draft' requires published_at IS NULL (CHECK constraint).
  (4, 26, 2, 'What the screening found, and what happens next',
     'Draft — waiting on the clinic to confirm the referral numbers before this goes out.',
     '[{"heading":"A hundred and forty checks in four hours","paragraphs":["Blood pressure, blood sugar and BMI, with volunteer nurses running four stations at once. The queue was out of the door by nine."]},{"heading":"Referrals","paragraphs":["A number of people were asked to follow up at a clinic. We are arranging transport for the ones who cannot get there on their own — final numbers to be confirmed."]}]'::jsonb,
     NULL,
     13, 'draft', true, 'gpt-4o-mini', false, NULL, pg_temp.ts(0,'19:00'), pg_temp.ts(0,'19:00'));


-- ============================================================
-- 15. FAVOURITES, FOLLOWS, OPERATOR CALENDAR
-- ============================================================
-- follows and operator_calendar are both 0 rows in the current database — two
-- whole features that render empty every time anyone opens them.
INSERT INTO favourites (beneficiary_id, event_id, favourited_at)
SELECT b.beneficiary_id, e.event_id, e.published_at + INTERVAL '2 days'
FROM beneficiaries b
CROSS JOIN events e
WHERE e.is_published
  AND e.completed_at IS NULL
  AND b.beneficiary_id <= 80
  AND ((b.beneficiary_id * 11 + e.event_id * 5) % 100) < 14
ON CONFLICT DO NOTHING;

INSERT INTO follows (beneficiary_id, operator_id, followed_at)
SELECT b.beneficiary_id, o.operator_id, b.created_at + INTERVAL '3 days'
FROM beneficiaries b
CROSS JOIN operators o
WHERE b.beneficiary_id <= 80
  AND ((b.beneficiary_id * 7 + o.operator_id * 13) % 10) < 5
ON CONFLICT DO NOTHING;

INSERT INTO operator_calendar (operator_id, title, location, description, start_ts, end_ts, created_at, updated_at) VALUES
  (0, 'Weekly programmes sync',        'Office',                  'Run through what each event still needs and who is picking it up.',                pg_temp.ts(0,'09:00'),  pg_temp.ts(0,'10:00'),  pg_temp.ts(-4,'09:00'), pg_temp.ts(-4,'09:00')),
  (0, 'Weekly programmes sync',        'Office',                  'Run through what each event still needs and who is picking it up.',                pg_temp.ts(1,'09:00'),  pg_temp.ts(1,'10:00'),  pg_temp.ts(-4,'09:00'), pg_temp.ts(-4,'09:00')),
  (1, 'Warehouse collection slot',     'Jurong Penjuru Warehouse','Lorry unloading window for the condominium collection.',                            pg_temp.ts(4,'18:00'),  pg_temp.ts(4,'21:00'),  pg_temp.ts(-1,'09:00'), pg_temp.ts(-1,'09:00')),
  (1, 'Transport company quote call',  'Phone',                   'Confirm the two-trip rate for the collection drive.',                               pg_temp.ts(1,'14:00'),  pg_temp.ts(1,'14:30'),  pg_temp.ts(0,'09:00'),  pg_temp.ts(0,'09:00')),
  (2, 'Funder update meeting',         'Partner office, CBD',     'Half-year update on programme reach and volunteer hours.',                          pg_temp.ts(2,'11:00'),  pg_temp.ts(2,'12:30'),  pg_temp.ts(-2,'09:00'), pg_temp.ts(-2,'09:00')),
  (2, 'New volunteer briefing',        'RECHARGE Centre',         'Walk the new sign-ups through how shifts, hours and certificates work.',            pg_temp.ts(1,'19:00'),  pg_temp.ts(1,'20:00'),  pg_temp.ts(-1,'09:00'), pg_temp.ts(-1,'09:00')),
  (0, 'Course content review',         'Office',                  'Review the AI teaching notes for the digital safety track before the next intake.', pg_temp.ts(3,'15:00'),  pg_temp.ts(3,'16:30'), pg_temp.ts(-1,'09:00'), pg_temp.ts(-1,'09:00')),
  (1, 'Site visit — Cochrane Lodge II','Cochrane Lodge II',       'Check the hall layout ahead of the year-end bedding drive.',                        pg_temp.ts(6,'10:00'),  pg_temp.ts(6,'11:30'), pg_temp.ts(0,'09:00'),  pg_temp.ts(0,'09:00'));


-- ============================================================
-- 16. RE-LINK PRESERVED CONTENT
-- ============================================================
-- These were nulled at the top so the TRUNCATE could stay CASCADE-free.
UPDATE ai_settings   SET updated_by = 0, updated_at = pg_temp.ts(-20,'09:00');
UPDATE course_tracks SET updated_by = 0;


-- ============================================================
-- 17. SEQUENCES
-- ============================================================
-- Every table above with an explicit PK needs its sequence moved past the
-- highest seeded id, or the app's next insert collides on the primary key.
SELECT setval(pg_get_serial_sequence('public.operators','operator_id'),              (SELECT COALESCE(max(operator_id),0)   FROM operators),              true);
SELECT setval(pg_get_serial_sequence('public.volunteers','volunteer_id'),            (SELECT COALESCE(max(volunteer_id),0)  FROM volunteers),             true);
SELECT setval(pg_get_serial_sequence('public.beneficiaries','beneficiary_id'),       (SELECT COALESCE(max(beneficiary_id),0) FROM beneficiaries),         true);
SELECT setval(pg_get_serial_sequence('public.events','event_id'),                    (SELECT COALESCE(max(event_id),0)      FROM events),                 true);
SELECT setval(pg_get_serial_sequence('public.forms','id'),                           (SELECT COALESCE(max(id),0)            FROM forms),                  true);
SELECT setval(pg_get_serial_sequence('public.form_fields','id'),                     (SELECT COALESCE(max(id),0)            FROM form_fields),            true);
SELECT setval(pg_get_serial_sequence('public.form_submissions','id'),                (SELECT COALESCE(max(id),0)            FROM form_submissions),       true);
SELECT setval(pg_get_serial_sequence('public.event_tasks','task_id'),                (SELECT COALESCE(max(task_id),0)       FROM event_tasks),            true);
SELECT setval(pg_get_serial_sequence('public.announcements','announcement_id'),      (SELECT COALESCE(max(announcement_id),0) FROM announcements),        true);
SELECT setval(pg_get_serial_sequence('public.certificates','certificate_id'),        (SELECT COALESCE(max(certificate_id),0) FROM certificates),          true);
SELECT setval(pg_get_serial_sequence('public.beneficiary_certificates','certificate_id'), (SELECT COALESCE(max(certificate_id),0) FROM beneficiary_certificates), true);
SELECT setval(pg_get_serial_sequence('public.event_photos','photo_id'),              (SELECT COALESCE(max(photo_id),0)      FROM event_photos),           true);
SELECT setval(pg_get_serial_sequence('public.event_blogs','blog_id'),                (SELECT COALESCE(max(blog_id),0)       FROM event_blogs),            true);
SELECT setval(pg_get_serial_sequence('public.broadcast_log','broadcast_id'),         (SELECT COALESCE(max(broadcast_id),0)  FROM broadcast_log),          true);
SELECT setval(pg_get_serial_sequence('public.volunteer_assignments','assignment_id'),(SELECT COALESCE(max(assignment_id),0) FROM volunteer_assignments),  true);
SELECT setval(pg_get_serial_sequence('public.operator_calendar','calendar_event_id'),(SELECT COALESCE(max(calendar_event_id),0) FROM operator_calendar),  true);


-- ============================================================
-- 18. DERIVED COUNTERS
-- ============================================================
-- events.num_signups / num_volunteers / num_favourites have no DB trigger —
-- they are maintained in application code (beneficiary/events.model.js,
-- operator/attendance.model.js). Deriving them here rather than typing them in
-- means they cannot drift from the rows actually inserted above.
UPDATE events e SET
  num_signups    = COALESCE((SELECT count(*) FROM registrations r          WHERE r.event_id = e.event_id), 0),
  num_volunteers = COALESCE((SELECT count(*) FROM volunteer_assignments va WHERE va.event_id = e.event_id
                                                                            AND va.status IN ('confirmed','completed')), 0),
  num_favourites = COALESCE((SELECT count(*) FROM favourites f            WHERE f.event_id = e.event_id), 0);

COMMIT;
