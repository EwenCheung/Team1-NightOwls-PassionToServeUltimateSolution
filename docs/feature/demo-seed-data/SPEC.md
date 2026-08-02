# Demo seed data — SPEC

Companion to [PLAN.md](PLAN.md). This is the data inventory: what gets deleted,
what gets kept, and exactly what gets written.

---

## 1. Scope

**In scope**
- 25 Supabase Auth accounts (3 operators, 10 volunteers, 12 participants), password `Abcd@1234`.
- 200 additional background people with no login (40 volunteers, 160 beneficiaries) so
  events have realistic attendance instead of 12 names recycled everywhere.
- 37 events spanning ~6 months back and ~2 months forward, with tasks, signups,
  assignments, attendance, hours, certificates, photos, blogs, announcements, forms.
- Full wipe of the existing transactional dataset.

**Out of scope**
- New storage uploads (reuse the four `CTG_Pic*.jpg` already public in `uploads`).
- Regenerating AI content (`course_notes`, `course_quizzes`, `course_notes_translations` are kept).
- Any schema change. This seed writes only to existing columns.

---

## 2. Wipe: what goes, what stays

### Kept (authored content / reference data / AI output that cost money)

`courses` (15) · `course_tracks` (5) · `course_notes` (5) · `course_notes_translations` (3) ·
`course_quizzes` (3) · `badge_definitions` (27) · `ai_settings` (1)

### Wiped

`announcement_reads` · `announcements` · `beneficiaries` · `beneficiary_certificates` ·
`beneficiary_course_personal_notes` · `beneficiary_course_progress` · `broadcast_log` ·
`certificates` · `event_blogs` · `event_photos` · `event_tasks` · `events` · `favourites` ·
`follows` · `form_fields` · `form_submissions` · `forms` · `operator_calendar` · `operators` ·
`registrations` · `session` · `task_interests` · `volunteer_assignments` · `volunteer_badges` ·
`volunteers`

### ⚠ `TRUNCATE ... CASCADE` would destroy kept content

`ai_settings.updated_by` and `course_tracks.updated_by` are FKs to `operators`. They are declared
`ON DELETE SET NULL`, but **`TRUNCATE CASCADE` does not honour `ON DELETE SET NULL`** — it
truncates the referencing table outright. A naive `TRUNCATE operators CASCADE` therefore wipes
`ai_settings` (the org context Vivian wrote) and `course_tracks` (the five teaching personas).

Required order:

```sql
UPDATE ai_settings   SET updated_by = NULL;
UPDATE course_tracks SET updated_by = NULL;

TRUNCATE  -- one statement, every table listed explicitly, NO CASCADE
  announcement_reads, announcements, beneficiary_certificates,
  beneficiary_course_personal_notes, beneficiary_course_progress, broadcast_log,
  certificates, event_blogs, event_photos, event_tasks, favourites, follows,
  form_fields, form_submissions, operator_calendar, registrations, session,
  task_interests, volunteer_assignments, volunteer_badges,
  events, forms, beneficiaries, volunteers
  RESTART IDENTITY;

DELETE FROM operators;
```

`session` is included so nobody stays logged in as a persona that no longer exists.
`operators` uses `DELETE` because preserved tables still reference it; unlike
`TRUNCATE`, `DELETE` honours their `ON DELETE SET NULL` constraints.

### Sequences

Every table below is written with explicit PKs, so after the inserts:

```sql
SELECT setval(pg_get_serial_sequence('public.events','event_id'), (SELECT max(event_id) FROM events));
-- …same for operators, volunteers, beneficiaries, event_tasks, announcements,
--   forms, form_fields, form_submissions, certificates, beneficiary_certificates,
--   event_photos, event_blogs, broadcast_log, volunteer_assignments, operator_calendar
```

---

## 3. Time model

One CTE drives everything:

```sql
-- "today" in Singapore, and the most recent Sunday on/before it
WITH anchor AS (
  SELECT (NOW() AT TIME ZONE 'Asia/Singapore')::date AS today,
         (NOW() AT TIME ZONE 'Asia/Singapore')::date
           - EXTRACT(DOW FROM (NOW() AT TIME ZONE 'Asia/Singapore')::date)::int AS sun0
)
```

- Events sit on `sun0 + (week_offset * 7)` days. Week offsets run **−25 … +12**.
- Every timestamp is built as `(date + '10:00'::time) AT TIME ZONE 'Asia/Singapore'`.
  Never bare — see `migration_fix_seed_event_timezone.sql` for why (a 7pm class
  displayed as 3am because Supabase's server clock is UTC).
- Week offsets are multiples of 7 days, so the badge engine's ISO-week streak
  arithmetic (`backend/models/volunteer/badges.model.js`) holds no matter which day
  the seed is run.

---

## 4. People

All login accounts use password `Abcd@1234`. Auth users are created by
`backend/scripts/seed_auth_users.mjs` with `email_confirm: true` and
`user_metadata.full_name` set to the persona name — that's what
`auth.controller.js` reads when it upserts the app-table row.

### 4.1 Operators (3)

| ID | Email | Name | Remit |
|---|---|---|---|
| **0** | `vivian_operator1@gmail.com` | Vivian Ng | Programmes Lead. Owns wellness + skill-enhancement events, wrote `ai_settings.org_context`. **ID 0 = the `AUTH_DISABLED` dev operator.** |
| 1 | `alvin_operator1@gmail.com` | Alvin Rajan | Operations & Logistics Lead. Owns the distribution drives. |
| 2 | `mei_operator1@gmail.com` | Mei Ling Chua | Community & Comms. Author of most announcements and all event blogs. |

Splitting event ownership three ways matters: the operator dashboard's "Latest
Event", the people-management table and the announcement author line all read
`operator_id`, and a single-owner dataset makes those look like one person's
side project.

### 4.2 Volunteers with logins (10)

`skills` come from `frontend/src/constants/volunteerSkills.js`; `languages` from the
communities Passion to Serve serves; `availability` uses the 21 `{day}_{morning|afternoon|evening}`
keys from `frontend/src/pages/Volunteer/Portal.vue`. All three feed
`computeMatchBreakdown()` — the match score is `skills 45% + languages 25% + availability 30%`,
so **these must vary between volunteers or every opportunity shows the same %**.

| ID | Email | Name | Skills | Languages | Availability | Joined | Shifts / hrs |
|---|---|---|---|---|---|---|---|
| **4** | `volunteer1@gmail.com` | Alice Tan | Teaching, Computer Literacy Training, IT Support | English, Mandarin | Sat+Sun all day | −26w | 23 / 93h |
| 5 | `volunteer2@gmail.com` | Ben Kumar | Driving, Logistics *(freeform)*, Admin / Data Entry | English, Tamil | Sat morning, weekday evenings | −25w | 16 / 72h |
| 6 | `volunteer3@gmail.com` | Chandra Rao | Translation / Interpretation, Teaching | English, Tamil, Bengali | Sat+Sun morning | −25w | 11 / 44h — **active −25…−17, gap, back from −8** (drives `welcome_back`) |
| 7 | `volunteer4@gmail.com` | Divya Menon | First Aid / CPR, Nursing / Medical | English, Tamil | Sat morning | −20w | 9 / 36h |
| 8 | `volunteer5@gmail.com` | Ethan Lim | Photography / Videography, Social Media | English, Mandarin | Sat+Sun afternoon | −18w | 8 / 34h |
| 9 | `volunteer6@gmail.com` | Farah Ismail | Cooking, Event Planning | English, Malay, Bahasa Indonesia | Sun all day | −16w | 7 / 26h |
| 10 | `volunteer7@gmail.com` | Gerald Ong | Financial Literacy Coaching, Public Speaking | English, Mandarin | Sat afternoon | −14w | 5 / 20h |
| 11 | `volunteer8@gmail.com` | Hui Shan Goh | Sports Coaching, Music / Performing Arts | English, Mandarin | Sun morning | −10w | 3 / 10h |
| 12 | `volunteer9@gmail.com` | Irfan Rahman | Graphic Design, Admin / Data Entry | English, Malay, Bengali | Weekday evenings | −7w | 2 / 9h |
| 13 | `volunteer10@gmail.com` | Jocelyn Wee | Childcare, Counselling | English, Mandarin | Sat morning | −3w | 1 / 4h + 1 upcoming |

Alice is ID 4 because `requireAuth.js` hardcodes `volunteer_id: 4` for the dev bypass.

Badge outcomes fall out of the shift history rather than being written directly
(`volunteer_badges` is left empty — the model computes and persists on first read):

- Alice: weeks −25…−14 and −11…−1 attended → longest run 12 → `streak_12w`, `consistency_3m`, `hours_50`, `jack_of_all_trades`, `member_6m`, all three `*_regular` depth badges.
- Chandra: ≥8-week gap between two active spans → `welcome_back`.
- Jocelyn: 1 shift → `first_event` + `hours_1` only. Deliberate: proves the
  "new volunteer, mostly-locked badge wall" state renders.

### 4.3 Background volunteers (40, no login)

IDs 14–53. Emails `volunteerN@seed.local` so they can never collide with a real
signup. Named, with skills/languages/availability and varied completed-shift histories.
Purpose: the operator's people-management table and the Kanban "in charge"
picker need more than 10 names to look like a real roster.

### 4.4 Beneficiaries with logins (12)

`interests` ∈ {`computer_literacy`, `language_literacy`, `financial_literacy`} (must match
`courses.track` — the planning/recommendation code keys straight off it).
`activity_tags` ∈ {`sports_fitness`, `health_wellness`, `social_activities`, `arts_creativity`}.
`starting_knowledge` is `{track: "beginner"|"some_experience"|"confident"}`.
All 12 have `profile_completed = true`.

| ID | Email | Name | Learning goal | Course progress | Story |
|---|---|---|---|---|---|
| **0** | `participant1@gmail.com` | Aminul Islam | "Use a computer for work forms" | computer_literacy 3/3 ✓, digital_safety 1/3 | Longest-running learner. Track certificate. 11 event registrations, 9 attended. **ID 0 = `AUTH_DISABLED` dev beneficiary.** |
| 3 | `participant2@gmail.com` | Rahim Sheikh | "Speak English with my supervisor" | language_literacy 2/3 | Mid-track — shows "continue where you left off" |
| 4 | `participant3@gmail.com` | Kumar Selvam | "Send money home without losing so much" | financial_literacy 3/3 ✓, computer_literacy 2/3 | Two tracks in flight, one certificate |
| 5 | `participant4@gmail.com` | Maung Win | "Not get cheated online" | digital_safety 3/3 ✓ | Certificate |
| 6 | `participant5@gmail.com` | Nurul Aisyah | "Cook cheaper meals in the dorm" | cooking_basics 3/3 ✓ | Certificate + wellness-event regular |
| 7 | `participant6@gmail.com` | Hasan Ali | "Learn to type" | computer_literacy 1/3 | Just started |
| 8 | `participant7@gmail.com` | Sunil Thapa | "Read letters from the office" | language_literacy 3/3 ✓, financial_literacy 1/3 | Prerequisite chain — finished one track, started the next |
| 9 | `participant8@gmail.com` | Miguel Santos | *(none set)* | — | Events only, no courses. Distribution regular. Proves the events-only path. |
| 10 | `participant9@gmail.com` | Zaw Htet | "Know if a message is a scam" | digital_safety 2/3 | Mid-track |
| 11 | `participant10@gmail.com` | Ravi Chandran | "Get an office job one day" | computer_literacy 3/3 ✓, financial_literacy 3/3 ✓ | Star learner — two certificates, the "route completed" showcase |
| 12 | `participant11@gmail.com` | Siti Mariam | "Feel less tired after work" | — | Wellness/yoga regular, no courses |
| 13 | `participant12@gmail.com` | Arjun Pillai | "Improve my English" | — | Onboarded this week, 1 upcoming registration, zero history. **Deliberate empty state.** |

IDs skip 1, 2, 4 to leave room; not meaningful.

### 4.5 Background beneficiaries (160, no login)

IDs 20–179, emails `participantN@seed.local`. Mixed nationalities reflecting the
community (Bangladeshi, Indian/Tamil, Burmese, Indonesian, Filipino, Nepali,
Chinese). Roughly 80% `profile_completed = true`, the rest partially filled —
a real NGO's database is not uniformly complete, and the operator's people table
should show that.

**This is the single most important part of the seed for "doesn't look empty".**
Without it, a 250-capacity distribution drive shows 9 signups.

---

## 5. Events

37 rows. A weekly Sunday backbone rotating `distribution → wellness → skill_enhancement`,
which is how the programme list in `docs/hackathon_information/` actually describes their
cadence, and which gives each category ~9 instances (enough for the depth badges).

`category` (3 values) drives the AI task playbook in `backend/utils/generateTasks.js` and the
badge depth groups. `interest_tags` (7 values) is the *separate* beneficiary-matching taxonomy —
see the note in `migration_event_interest_tags.sql` about why these are two columns and not one.
Both get set.

### 5.1 Past events — IDs 1–26, week offsets −25 … 0

All `is_published = true`, `completed_at` set, `completed_by` = the owning operator,
`volunteer_hours` 3–6.

| ID | Week | Title | Category | Owner |
|---|---|---|---|---|
| 1 | −25 | Chinese New Year Care Pack Distribution | distribution | Alvin |
| 2 | −24 | Morning Yoga & Stretch | wellness | Vivian |
| 3 | −23 | Computer Basics: Mouse, Keyboard & Email | skill_enhancement | Vivian |
| 4 | −22 | Pre-Loved Clothes Distribution | distribution | Alvin |
| 5 | −21 | Zumba Fitness Session | wellness | Vivian |
| 6 | −20 | English Conversation Class (Beginner) | skill_enhancement | Vivian |
| 7 | −19 | GIFTIK Collection & Sorting Drive | distribution | Alvin |
| 8 | −18 | Guided Meditation & Rest | wellness | Vivian |
| 9 | −17 | Financial Literacy: Saving & Remittance | skill_enhancement | Vivian |
| 10 | −16 | Essential Supplies Distribution | distribution | Alvin |
| 11 | −15 | Health Screening Day | wellness | Mei Ling |
| 12 | −14 | Digital Safety: Spotting Scams | skill_enhancement | Vivian |
| 13 | −13 | Pre-Loved Clothes Distribution | distribution | Alvin |
| 14 | −12 | Cricket & Community Sports Morning | wellness | Mei Ling |
| 15 | −11 | Cooking on a Budget Workshop | skill_enhancement | Vivian |
| 16 | −10 | Festive Care Pack Distribution | distribution | Alvin |
| 17 | −9 | Morning Yoga & Stretch | wellness | Vivian |
| 18 | −8 | Computer Basics: Files, Folders & Attachments | skill_enhancement | Vivian |
| 19 | −7 | GIFTIK Collection & Sorting Drive | distribution | Alvin |
| 20 | −6 | Zumba Fitness Session | wellness | Vivian |
| 21 | −5 | English Conversation Class (Everyday Situations) | skill_enhancement | Vivian |
| 22 | −4 | Back-to-Work Shoe & Uniform Drive | distribution | Alvin |
| 23 | −3 | Guided Meditation & Rest | wellness | Vivian |
| 24 | −2 | Financial Literacy: Budgeting for Family Support | skill_enhancement | Vivian |
| 25 | −1 | Essential Supplies Distribution | distribution | Alvin |
| 26 | 0 | Health Screening Day | wellness | Mei Ling |

### 5.2 Upcoming events — IDs 27–35, week offsets +1 … +9

`is_published = true`, no `completed_at`. Signups partial and uneven — one at ~90%
capacity (shows "filling up"), one at ~15% (shows an event that needs promotion).

| ID | Week | Title | Category | Owner |
|---|---|---|---|---|
| 27 | +1 | Digital Safety: Two-Factor Authentication | skill_enhancement | Vivian |
| 28 | +2 | Pre-Loved Clothes Distribution | distribution | Alvin |
| 29 | +3 | Morning Yoga & Stretch | wellness | Vivian |
| 30 | +4 | Cooking on a Budget Workshop | skill_enhancement | Vivian |
| 31 | +5 | GIFTIK Collection & Sorting Drive | distribution | Alvin |
| 32 | +6 | Zumba Fitness Session | wellness | Vivian |
| 33 | +7 | Resume & Job Application Workshop | skill_enhancement | Mei Ling |
| 34 | +8 | Festive Care Pack Distribution | distribution | Alvin |
| 35 | +9 | Cricket & Community Sports Morning | wellness | Mei Ling |

### 5.3 Drafts — IDs 36–37, `is_published = false`

| ID | Week | Title | Category | Owner |
|---|---|---|---|---|
| 36 | +10 | Excel for Beginners | skill_enhancement | Vivian |
| 37 | +12 | Year-End Clothes & Bedding Drive | distribution | Alvin |

Unpublished-but-being-planned is a real state the publish workflow supports
(`migration_event_publish_workflow.sql`); without one the operator's draft filter is empty.

### 5.4 Per-event fields

| Field | Rule |
|---|---|
| `location` | Real recreation centres / dorms: Kranji RC, Tuas South RC, Soon Lee RC, Terusan RC, Penjuru Recreation Club, RECHARGE Centre Sembawang, Westlite Woodlands, Cochrane Lodge II |
| `max_signups` | distribution 150–250 · wellness 30–60 · skill 20–40 |
| `max_volunteers` | distribution 15–25 · wellness 3–6 · skill 3–8 |
| `skills_needed` | 2–3 from the volunteer skill vocabulary, chosen so different volunteers top different events |
| `languages_needed` | 1–3 of English / Tamil / Bengali / Mandarin / Bahasa Indonesia / Burmese |
| `interest_tags` | 1–2 of the 7-value taxonomy |
| `poster` | Rotate the four existing public `uploads/CTG_Pic{1..4}.jpg` URLs |
| `num_signups`, `num_volunteers` | **Not typed in.** Recomputed at the end of the seed (§9) |

---

## 6. Operations data

### 6.1 `event_tasks` — the Kanban boards (162 rows)

Pain point #1 ("communication between events interleaves; hard to track what's
pending") is what this board answers, so it has to look *worked-on*, not
freshly generated. Today's DB is 109/130 `todo`, which reads as "AI generated
this and nobody touched it".

- **Events 27–31** (near-term upcoming): full 9–10 task boards, mixed status —
  roughly 3 `done`, 3 `in_progress`, 4 `todo`. **2–3 tasks per board with
  `needs_help = true`.** Some `assigned_volunteer_id` set, some
  `assigned_to_operator = true`, some unassigned.
- **Events 22–26** (recent past): full boards, all `done`.
- **Events 1–21**: light 4-task boards, all `done`.
- **Events 32–37**: 0–4 tasks (not planned yet). Gives the operator somewhere
  to demo "Generate tasks with AI" live.

`role` values from the vocabulary already in use: Planning, Venue, Outreach,
Registration, Logistics, Instructor, Media, Catering, Social Media,
Post-execution, Recognition. Task titles/descriptions follow the org's real
Planning → Execution → Post-execution workflow in `generateTasks.js` (WhatsApp,
email, notice boards, giving.sg, Facebook/LinkedIn as the actual channels).

### 6.2 `task_interests` (~8 rows) — currently 0 in prod

Volunteers raising a hand on `needs_help` tasks for events 27–29. This is the
whole point of the flag, and the feature currently renders empty.

### 6.3 `registrations` (1,577 rows)

- The 12 login personas get **hand-written** registrations so their individual
  stories are exact (Aminul 11, Arjun 1 upcoming, Miguel distribution-only, etc.).
- The 160 background beneficiaries are filled in deterministically rather than
  row-by-row, e.g. `WHERE (b.beneficiary_id * 7 + e.event_id * 3) % 5 < 2`, which
  keeps the file short and still gives every event an uneven, plausible turnout.
- Past events: `present = true` for ~85%, `attendance_updated` set. The other ~15%
  are `present = false` no-shows — needed for the attendance screen and for the
  badge engine's no-show streak-freeze logic to have anything to freeze.
- `photo_consent = true` on ~70%.
- `response_id` links to `form_submissions` on the 5 events that have forms.

### 6.4 `volunteer_assignments` (341 rows)

- `status = 'completed'` for past events, matching each volunteer's shift-count
  target in §4.2.
- `status = 'confirmed'` for upcoming.
- **2 rows `status = 'pending'`** on events 27–28 so the operator has something
  waiting on them.
- `role` varied per volunteer (≥3 distinct roles for Alice → `jack_of_all_trades`):
  Packing Helper, Logistics Support, Session Facilitator, Course Assistant,
  Registration Desk, Photographer, Driver, Team Lead.

### 6.5 `certificates` (volunteer hours, 273 rows)

One per completed assignment, `hours` = the event's `volunteer_hours`,
`issued_at` = event end. `certificate_url` left NULL (generated on demand).
Totals must match §4.2 — the hours milestones badges read this table, not
`volunteer_assignments`.

### 6.6 `beneficiary_certificates` (211 rows)

- `kind = 'track'` for the 6 personas who completed a track (Aminul, Kumar,
  Maung, Nurul, Sunil, Ravi ×2). `context_json` carries `lesson_count` and
  `lesson_titles` — copy the shape already in the DB.
- `kind = 'event'` for 204 attendees of events 24–26.
- The CHECK constraint is strict: `event` ⇒ `track IS NULL`; `track` ⇒
  `track IS NOT NULL AND event_id IS NULL`.

### 6.7 `forms` / `form_fields` / `form_submissions`

5 forms (not 17), attached to events 24, 27, 30, 33, 36. 4–5 fields each, using
all four supported types (`text`, `dropdown`, `single_select`, `multi_select`) —
`migration_form_field_types.sql`. There are 14 fields and 178 submissions with realistic answers,
referenced back from `registrations.response_id`.

### 6.8 `announcements` (14) + `announcement_reads` (733) + `broadcast_log` (5)

Spread across the 6 months, not clustered. All four `announcement_type_enum`
values used, all four audiences used:

| # | Type | Audience | Gist |
|---|---|---|---|
| 1 | `update` | `all_beneficiaries` | Welcome / how the platform works |
| 2 | `update` | `all_volunteers` | Welcome volunteers, how shifts work |
| 3–8 | `new_event` | `all_beneficiaries` | One per major upcoming event |
| 9 | `rescheduled` | `event_participants` | Event 29 moved to a later start |
| 10 | `cancelled` | `event_participants` | A wet-weather cancellation, week −12 |
| 11–12 | `update` | `event_attendees` | "Your certificate is ready" for events 24 and 26 |
| 13–14 | `update` | `all_volunteers` | Hours milestone reminder; new roles open |

`announcement_reads` covers ~60% of recipients, deliberately **not** 100% — some
unread counts should be non-zero. `broadcast_log` gets 5 rows (4 `sent`, 1
`skipped`) tied to the announcements that went out over WhatsApp.

### 6.9 `event_photos` (16) + `event_blogs` (4)

- Photos on events 19, 22, 25, 26 using the four existing public URLs.
  Mostly `consent_ok = true` + `subject_consent_attested = true`; **one
  `consent_ok = false` and one `excluded_by_operator = true`** so the consent
  moderation UI has something to moderate.
- Blogs: 3 `status = 'published'` (events 19, 22, 25) with `published_at` set,
  1 `draft` (event 26, `published_at` must be NULL — CHECK constraint).
  `ai_generated = true` on all four, `edited_by_operator = true` on one.
  `hero_photo_id` → a seeded photo. `body` is the existing
  `[{heading, paragraphs[]}]` JSON shape.
  The public `/blog` index is currently the thinnest page in the app.

### 6.10 `favourites` (96) · `follows` (111) · `operator_calendar` (8)

`follows` and `operator_calendar` are both **0 rows in production today** — two
features that render empty on every demo. Calendar entries: weekly team sync,
warehouse collection slots, two funder meetings, a volunteer briefing.

### 6.11 Learning data

- `beneficiary_course_progress` — per §4.4. `completed_at` spread over months, in
  track order, so "you finished lesson 2 three weeks ago" reads true.
- `beneficiary_course_personal_notes` — 8 rows of realistic learner notes
  (bulleted, some in mixed English/Tamil/Mandarin, mirroring what's already there).
- `ai_settings` — kept, `updated_by` repointed to Vivian (operator 0).
- `course_tracks.updated_by` — repointed to Vivian.

---

## 7. Row-count summary

| Table | Now | After |
|---|---:|---:|
| operators | 6 | 3 |
| volunteers | 11 | 50 (10 login + 40 background) |
| beneficiaries | 8 | 172 (12 login + 160 background) |
| events | 57 | 37 (26 past · 9 upcoming · 2 draft) |
| event_tasks | 130 | 162 |
| task_interests | 0 | 9 |
| registrations | 18 | 1,577 |
| volunteer_assignments | 36 | 341 |
| certificates | 21 | 273 |
| beneficiary_certificates | 7 | 211 |
| announcements | 8 | 14 |
| announcement_reads | 9 | 733 |
| broadcast_log | 2 | 5 |
| forms / fields / submissions | 17 / 44 / 9 | 5 / 14 / 178 |
| event_photos | 13 | 16 |
| event_blogs | 3 | 4 (3 published + 1 draft) |
| favourites / follows | 2 / 0 | 96 / 111 |
| operator_calendar | 0 | 8 |
| beneficiary_course_progress | 9 | 36 |
| beneficiary_course_personal_notes | 5 | 8 |
| volunteer_badges | 17 | 0 *(derived on read)* |
| courses / tracks / notes / quizzes / translations | 15/5/5/3/3 | **unchanged** |
| badge_definitions | 27 | **unchanged** |

---

## 8. Deliverables

| File | Purpose |
|---|---|
| `backend/scripts/seed_auth_users.mjs` | Creates the 25 auth users via `supabase.auth.admin.createUser`. Idempotent (skips existing emails). Needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` from `backend/.env`. Must be the admin API, not a raw `auth.users` INSERT — the API also writes the `auth.identities` row that email+password login requires. |
| `seed_demo_full.sql` | Wipe + insert + `setval` + counter recompute, in one transaction. |
| *(delete)* `seed_demo_events.sql`, `seed_demo_badges.sql`, `seed_giftk_demo.sql` | Superseded. They hardcode `operator_id 6` / `volunteer_id 4` and would corrupt this dataset if re-run. |

---

## 9. Final step inside the SQL — recompute counters

`events.num_signups` / `num_volunteers` have no DB trigger; they're maintained in
application code (`beneficiary/events.model.js`, `operator/attendance.model.js`).
Deriving them rather than typing them means they can't drift from the rows
actually inserted:

```sql
UPDATE events e SET
  num_signups    = COALESCE((SELECT count(*) FROM registrations r
                             WHERE r.event_id = e.event_id), 0),
  num_volunteers = COALESCE((SELECT count(*) FROM volunteer_assignments va
                             WHERE va.event_id = e.event_id
                               AND va.status IN ('confirmed','completed')), 0),
  num_favourites = COALESCE((SELECT count(*) FROM favourites f
                             WHERE f.event_id = e.event_id), 0);
```

---

## 10. Verification checklist (Playwright, one subagent per role)

Per CLAUDE.md these run in parallel, each with its own backend+frontend port pair
(the `VITE_AUTH_ROLE` bypass fixes one role per running frontend) and its own
browser tab.

**Public** — `/events` shows 9 upcoming with posters and partial capacity bars;
`/blog` lists 3 posts with hero images; a post renders headings + paragraphs.

**Operator** (login `vivian_operator1@gmail.com`) — dashboard shows a recent
"Latest Event" and recent announcements, not empty cards; events list shows
26 past / 9 upcoming / 2 draft under the right filters; open event 27's Kanban —
tasks spread across all three columns, `needs_help` flags visible, some assigned;
people management shows 1,577 signups across events with attendance marked;
attendance screen for event 26 shows present/no-show mix; AI settings still has
the org context; AI teaching still shows 5 track personas.

**Volunteer** (login `volunteer1@gmail.com` / Alice) — opportunities list shows a
**spread** of match %, not all identical (if they're identical, `skills_needed`
didn't get set); My Shifts shows 23 completed + upcoming; Hours & Certificates
shows 93h; badges page populates on first load with streaks and depth badges
earned and `hours_100` in progress. Then check `volunteer10@gmail.com` shows the
one-shift new-volunteer state without erroring.

**Beneficiary** (login `participant1@gmail.com` / Aminul) — home shows a
next-step recommendation; courses show computer_literacy 3/3 with a certificate
and digital_safety 1/3 in progress; My Notes shows saved notes; calendar shows
past + upcoming registrations. Then `participant12@gmail.com` (Arjun) for the
zero-history empty state.

Console must be clean on every page — a missing FK or a NULL where the UI expects
an array shows up there first.
