-- ============================================================
-- Passion To Serve — canonical schema
-- Fresh CREATE TABLE statements; run against a clean Neon instance.
-- No migrations, no ALTERs.
-- ============================================================

-- ── ENUM ──────────────────────────────────────────────────────────────────
CREATE TYPE announcement_type_enum AS ENUM ('cancelled', 'rescheduled', 'new_event', 'update');

-- ── SESSION STORE (connect-pg-simple) ─────────────────────────────────────
CREATE TABLE public.session (
    sid    VARCHAR   PRIMARY KEY,
    sess   JSON      NOT NULL,
    expire TIMESTAMP NOT NULL
);
CREATE INDEX "IDX_session_expire" ON public.session (expire);

-- ── CORE USER TABLES ──────────────────────────────────────────────────────
CREATE TABLE public.operators (
    operator_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    email       TEXT UNIQUE NOT NULL,
    name        TEXT,
    picture     TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.beneficiaries (
    beneficiary_id     INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    email              TEXT UNIQUE NOT NULL,   -- Supabase email auth identity
    phone              TEXT,
    name               TEXT,
    telegram           TEXT,
    picture            TEXT,
    interests          TEXT[],  -- course tracks; matches courses.track: computer_literacy | language_literacy | financial_literacy
    activity_tags      TEXT[],  -- general activity interests: sports_fitness | health_wellness | social_activities | arts_creativity
    learning_goal      TEXT,
    starting_knowledge JSONB,   -- optional self-assessment per interest track, e.g. { computer_literacy: "beginner" | "some_experience" | "confident" }
    profile_completed  BOOLEAN NOT NULL DEFAULT false,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.volunteers (
    volunteer_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    email        TEXT UNIQUE NOT NULL,   -- Supabase email auth identity
    phone        TEXT,
    name         TEXT,
    skills       TEXT[],
    languages    TEXT[],
    availability JSONB,
    background   TEXT,  -- freeform "tell us about yourself", read by the AI skill-suggestion endpoint
    picture      TEXT,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- ── FORMS ─────────────────────────────────────────────────────────────────
CREATE TABLE public.forms (
    id         INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    title      TEXT    NOT NULL,
    published  BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX idx_forms_published ON public.forms (published);

CREATE TABLE public.form_fields (
    id         INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    form_id    INTEGER NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
    name       TEXT    NOT NULL,
    label      TEXT    NOT NULL,
    required   BOOLEAN NOT NULL DEFAULT false,
    max_len    INTEGER NOT NULL DEFAULT 500,
    sort_order INTEGER NOT NULL DEFAULT 0,
    type       TEXT    NOT NULL DEFAULT 'text',  -- 'text' | 'single_select' | 'dropdown' | 'multi_select'
    options    TEXT[]                            -- 2+ entries required when type != 'text'
);
CREATE INDEX idx_form_fields_form_id ON public.form_fields (form_id);

CREATE TABLE public.form_submissions (
    id         INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    form_id    INTEGER NOT NULL REFERENCES public.forms(id) ON DELETE CASCADE,
    answers    JSONB   NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
CREATE INDEX idx_form_submissions_form_id ON public.form_submissions (form_id);

-- ── EVENTS ────────────────────────────────────────────────────────────────
CREATE TABLE public.events (
    event_id       INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    operator_id    INTEGER     NOT NULL,
    title          VARCHAR(40) NOT NULL,
    subheader      TEXT,
    description    TEXT        NOT NULL,
    location       VARCHAR(40),
    category       TEXT,  -- optional; 'distribution' | 'wellness' | 'skill_enhancement' | null. Drives the AI task-generation playbook.
    start_ts       TIMESTAMP WITH TIME ZONE NOT NULL,
    end_ts         TIMESTAMP WITH TIME ZONE NOT NULL,
    poster         TEXT,
    max_signups    INTEGER,
    num_signups    INTEGER DEFAULT 0,
    num_favourites INTEGER DEFAULT 0,
    max_volunteers INTEGER DEFAULT 0,  -- 0 = not accepting volunteers
    num_volunteers INTEGER DEFAULT 0,
    skills_needed     TEXT[],  -- optional; used by the AI role-match score. NULL/empty = open to anyone
    languages_needed  TEXT[],  -- optional; used by the AI role-match score. NULL/empty = open to anyone
    interest_tags     TEXT[],  -- optional, 0+ of the 7 beneficiary interest/activity tags (see frontend/src/constants/interests.js).
                                -- Distinct from `category` above: this drives beneficiary-side event-feed sorting/filtering by
                                -- interest match, not the operator's AI task-generation playbook. An event can be both e.g.
                                -- category='skill_enhancement' (it's a workshop, for task drafting) and
                                -- interest_tags={'computer_literacy'} (it's about computers, for beneficiary matching).
    signup_link    TEXT,
    form_id        INTEGER REFERENCES public.forms(id) ON DELETE SET NULL,
    is_published   BOOLEAN NOT NULL DEFAULT false,  -- "recruiting" until the operator publishes it.
                                                     -- Volunteers can see/sign up regardless of this;
                                                     -- beneficiaries only once true. See
                                                     -- docs/feature/event-publish-workflow/SPEC.md.
    published_at   TIMESTAMP WITH TIME ZONE,
    -- Set when the operator presses "End Event", which releases volunteer hours
    -- and participant certificates together. Deliberately additive: event
    -- filtering, the beneficiary feed and attendance locking all still derive
    -- from end_ts. This means "the organiser closed this out", which is a
    -- different fact from "the end time has passed".
    completed_at   TIMESTAMP WITH TIME ZONE,
    completed_by   INTEGER REFERENCES public.operators (operator_id) ON DELETE SET NULL,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT events_operator_id_fkey
        FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id) ON DELETE CASCADE
);
CREATE INDEX idx_events_operator_id ON public.events (operator_id);

-- ── BENEFICIARY ↔ EVENT RELATIONS ─────────────────────────────────────────
CREATE TABLE public.registrations (
    beneficiary_id     INTEGER NOT NULL,
    event_id           INTEGER NOT NULL,
    registered_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    present            BOOLEAN   DEFAULT false,
    attendance_updated TIMESTAMP,
    response_id        INTEGER REFERENCES public.form_submissions(id) ON DELETE SET NULL,
    CONSTRAINT registrations_pkey PRIMARY KEY (beneficiary_id, event_id),
    CONSTRAINT registrations_beneficiary_id_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT registrations_event_id_fkey
        FOREIGN KEY (event_id)       REFERENCES public.events (event_id)              ON DELETE CASCADE
);
CREATE INDEX idx_registrations_event_id ON public.registrations (event_id);

CREATE TABLE public.favourites (
    beneficiary_id INTEGER NOT NULL,
    event_id       INTEGER NOT NULL,
    favourited_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT favourites_pkey PRIMARY KEY (beneficiary_id, event_id),
    CONSTRAINT favourites_beneficiary_id_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT favourites_event_id_fkey
        FOREIGN KEY (event_id)       REFERENCES public.events (event_id)              ON DELETE CASCADE
);
CREATE INDEX idx_favourites_event_id ON public.favourites (event_id);

CREATE TABLE public.follows (
    beneficiary_id INTEGER NOT NULL,
    operator_id    INTEGER NOT NULL,
    followed_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT follows_pkey PRIMARY KEY (beneficiary_id, operator_id),
    CONSTRAINT follows_beneficiary_id_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT follows_operator_id_fkey
        FOREIGN KEY (operator_id)    REFERENCES public.operators (operator_id)        ON DELETE CASCADE
);
CREATE INDEX idx_follows_operator_id ON public.follows (operator_id);

-- ── VOLUNTEER ↔ EVENT RELATIONS ───────────────────────────────────────────
CREATE TABLE public.volunteer_assignments (
    assignment_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    volunteer_id  INTEGER NOT NULL,
    event_id      INTEGER NOT NULL,
    role          TEXT,
    status        TEXT NOT NULL DEFAULT 'pending',  -- pending | confirmed | completed | cancelled
    assigned_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT va_volunteer_fkey
        FOREIGN KEY (volunteer_id) REFERENCES public.volunteers (volunteer_id) ON DELETE CASCADE,
    CONSTRAINT va_event_fkey
        FOREIGN KEY (event_id)     REFERENCES public.events (event_id)        ON DELETE CASCADE,
    CONSTRAINT va_unique UNIQUE (volunteer_id, event_id)
);
CREATE INDEX idx_va_event_id     ON public.volunteer_assignments (event_id);
CREATE INDEX idx_va_volunteer_id ON public.volunteer_assignments (volunteer_id);

-- ── CERTIFICATES ──────────────────────────────────────────────────────────
CREATE TABLE public.certificates (
    certificate_id  INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    volunteer_id    INTEGER NOT NULL,
    event_id        INTEGER,         -- nullable: cert survives event deletion
    hours           NUMERIC,
    certificate_url TEXT,
    issued_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT certificates_volunteer_fkey
        FOREIGN KEY (volunteer_id) REFERENCES public.volunteers (volunteer_id) ON DELETE CASCADE,
    CONSTRAINT certificates_event_fkey
        FOREIGN KEY (event_id)     REFERENCES public.events (event_id)        ON DELETE SET NULL
);

-- ── OPERATOR CONTENT ──────────────────────────────────────────────────────
-- ── BENEFICIARY CERTIFICATES ──────────────────────────────────────────────
-- Beneficiaries could not previously be issued anything: certificates.volunteer_id
-- is NOT NULL with a hard FK, and volunteer_badges is volunteer-only. This is
-- the beneficiary equivalent — one table for two kinds of award, because they
-- are the same thing to every consumer ("earned a printable document, on a
-- date") and the awards page wants one ordered list, not a UNION ALL.
--
-- Everything the certificate says is SNAPSHOT into the row at issue time.
-- Track completion is "lessons done = lessons in track" and the right-hand side
-- grows when staff add a lesson, so a recomputed value would silently revoke
-- the certificate of everyone who had already finished. An event can likewise
-- be renamed or deleted afterwards. The document must not change under them.
--
-- Per-lesson badges have no table: they are derived from
-- beneficiary_course_progress rows, so adding a course creates its badge for
-- free with no seed to drift.
CREATE TABLE public.beneficiary_certificates (
    certificate_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    beneficiary_id INTEGER NOT NULL,
    kind           TEXT    NOT NULL,   -- 'event' | 'track'
    event_id       INTEGER,            -- set when kind='event'
    track          TEXT,               -- set when kind='track'
    title          TEXT NOT NULL,      -- snapshot: 'Certificate of Participation' | '… of Completion'
    subtitle       TEXT,               -- snapshot: event title | track label
    context_json   JSONB,              -- snapshot: lesson titles / event date / organiser
    completed_on   DATE NOT NULL,      -- event end date, or date of the final lesson (NOT the click date)
    issued_by      INTEGER,            -- operator; NULL for self-earned track certificates
    issued_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT bc_beneficiary_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT bc_event_fkey
        FOREIGN KEY (event_id)  REFERENCES public.events    (event_id)    ON DELETE SET NULL,
    CONSTRAINT bc_issued_by_fkey
        FOREIGN KEY (issued_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL,
    CONSTRAINT bc_kind_chk CHECK (kind IN ('event', 'track')),
    -- The asymmetry is deliberate: an event certificate is NOT required to keep
    -- its event_id, because ON DELETE SET NULL fires when the event is deleted.
    -- Requiring it here would make DELETE FROM events raise a check violation.
    CONSTRAINT bc_target_chk CHECK (
        (kind = 'event' AND track IS NULL)
     OR (kind = 'track' AND track IS NOT NULL AND event_id IS NULL)
    )
);
-- Partial, because event_id/track are each NULL for the other kind. Anything
-- inserting against these must repeat the predicate in the ON CONFLICT target.
CREATE UNIQUE INDEX uq_bc_event ON public.beneficiary_certificates (beneficiary_id, event_id) WHERE kind = 'event';
CREATE UNIQUE INDEX uq_bc_track ON public.beneficiary_certificates (beneficiary_id, track)    WHERE kind = 'track';
CREATE INDEX idx_bc_beneficiary ON public.beneficiary_certificates (beneficiary_id);
CREATE INDEX idx_bc_event       ON public.beneficiary_certificates (event_id);

CREATE TABLE public.announcements (
    announcement_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    operator_id     INTEGER      NOT NULL,
    event_id        INTEGER,
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    type            announcement_type_enum NOT NULL,
    audience        TEXT,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT announcements_operator_id_fkey
        FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id) ON DELETE CASCADE,
    CONSTRAINT announcements_event_id_fkey
        FOREIGN KEY (event_id)    REFERENCES public.events (event_id)       ON DELETE CASCADE
);
CREATE INDEX idx_announcements_operator_id ON public.announcements (operator_id);

-- Per-recipient read state, shared across roles. Absence of a row means
-- unread, so no backfill is needed and a standing welcome announcement
-- shows as new to every fresh signup automatically.
-- No FK on recipient_id: it points at beneficiaries or volunteers
-- depending on recipient_role, which one FK can't express.
CREATE TABLE public.announcement_reads (
    announcement_id INTEGER NOT NULL,
    recipient_role  TEXT    NOT NULL,  -- 'beneficiary' | 'volunteer'
    recipient_id    INTEGER NOT NULL,
    read_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT announcement_reads_pkey
        PRIMARY KEY (announcement_id, recipient_role, recipient_id),
    CONSTRAINT announcement_reads_announcement_fkey
        FOREIGN KEY (announcement_id)
        REFERENCES public.announcements (announcement_id) ON DELETE CASCADE
);
CREATE INDEX idx_announcement_reads_recipient
    ON public.announcement_reads (recipient_role, recipient_id);

CREATE TABLE public.operator_calendar (
    calendar_event_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    operator_id       INTEGER NOT NULL,
    title             TEXT    NOT NULL,
    location          TEXT,
    description       TEXT,
    start_ts          TIMESTAMP WITH TIME ZONE NOT NULL,
    end_ts            TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT fk_operator_id
        FOREIGN KEY (operator_id) REFERENCES public.operators (operator_id)
        ON UPDATE CASCADE ON DELETE CASCADE
);

-- ── BENEFICIARY COURSE LIBRARY ────────────────────────────────────────────
-- Teaching profile for the AI teacher, held per TRACK. Every course in a track
-- shares it, so adding a lesson to an existing track needs no new coaching —
-- which matters because nonprofit staff, not developers, will be adding them.
-- `label` lives here so a new track gets a readable name without a frontend
-- change. Courses may override (see courses.teaching_* below).
CREATE TABLE public.course_tracks (
    track            TEXT PRIMARY KEY,   -- matches courses.track
    label            TEXT NOT NULL,
    teaching_persona TEXT,               -- who the teacher should be
    teaching_notes   TEXT,               -- how to teach this subject; what the learner may not know yet
    icon             TEXT,               -- emoji shown on this track's lesson badges
    updated_by       INTEGER,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_tracks_updated_by_fkey
        FOREIGN KEY (updated_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL
);

CREATE TABLE public.courses (
    course_id        INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    track            TEXT    NOT NULL,   -- computer_literacy | language_literacy | financial_literacy
    order_in_track   INTEGER NOT NULL,   -- position within the track; sequential unlock
    title            TEXT    NOT NULL,
    description      TEXT,
    youtube_video_id TEXT    NOT NULL,
    -- OVERRIDES of the track's teaching profile (see course_tracks above).
    -- NULL = inherit, which is the normal case: how you teach is a property of
    -- the subject, so a course added later is coached correctly for free. Only
    -- set these when one specific lesson needs something different.
    teaching_persona TEXT,
    teaching_notes   TEXT,
    skills_taught    TEXT[],           -- what a learner can do after finishing
    prerequisites    TEXT[],           -- what they should already be able to do
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT courses_track_order_unique UNIQUE (track, order_in_track)
);
-- NOTE: skills_taught/prerequisites are captured but not yet consumed —
-- unlocking still runs off order_in_track. They exist so the teaching-profile
-- UI can collect the data now rather than asking the NGO to enter it twice
-- when the dependency graph is built.

-- Presence of a row = beneficiary completed that course. available/locked
-- are derived at read-time from track order, not stored.
CREATE TABLE public.beneficiary_course_progress (
    beneficiary_id INTEGER NOT NULL,
    course_id      INTEGER NOT NULL,
    completed_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT bcp_pkey PRIMARY KEY (beneficiary_id, course_id),
    CONSTRAINT bcp_beneficiary_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT bcp_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);
CREATE INDEX idx_bcp_beneficiary_id ON public.beneficiary_course_progress (beneficiary_id);

-- One cached AI note set per course, shared across all beneficiaries.
CREATE TABLE public.course_notes (
    course_id    INTEGER PRIMARY KEY,
    content      JSONB,
    status       TEXT NOT NULL DEFAULT 'failed',  -- ready | failed
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_notes_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);

-- Timestamped captions cached once per course/language. Runtime reads use
-- this before attempting YouTube, whose shared-cloud-IP responses are not
-- reliable enough to sit on the learner request path.
CREATE TABLE public.course_transcripts (
    course_id        INTEGER NOT NULL,
    youtube_video_id TEXT    NOT NULL,
    language         TEXT    NOT NULL DEFAULT 'en',
    segments         JSONB   NOT NULL,
    fetched_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_transcripts_pkey PRIMARY KEY (course_id, language),
    CONSTRAINT course_transcripts_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE,
    CONSTRAINT course_transcripts_segments_array
        CHECK (jsonb_typeof(segments) = 'array')
);

-- The learner's own notes, private to them. Distinct from `course_notes`,
-- which is one shared AI-generated set per course.
CREATE TABLE public.beneficiary_course_personal_notes (
    beneficiary_id INTEGER NOT NULL,
    course_id      INTEGER NOT NULL,
    content        TEXT NOT NULL DEFAULT '',
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT bcpn_pkey PRIMARY KEY (beneficiary_id, course_id),
    CONSTRAINT bcpn_beneficiary_fkey
        FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries (beneficiary_id) ON DELETE CASCADE,
    CONSTRAINT bcpn_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);
CREATE INDEX idx_bcpn_beneficiary_id ON public.beneficiary_course_personal_notes (beneficiary_id);

CREATE TABLE public.course_quizzes (
    course_id    INTEGER PRIMARY KEY,
    content      JSONB,
    status       TEXT NOT NULL DEFAULT 'failed',  -- ready | failed
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT course_quizzes_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);

CREATE TABLE public.course_notes_translations (
    course_id    INTEGER NOT NULL,
    lang         TEXT    NOT NULL,
    content      JSONB,
    status       TEXT NOT NULL DEFAULT 'failed',
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT cnt_pkey PRIMARY KEY (course_id, lang),
    CONSTRAINT cnt_course_fkey
        FOREIGN KEY (course_id) REFERENCES public.courses (course_id) ON DELETE CASCADE
);

-- ── COMMUNICATION CENTRE ──────────────────────────────────────────────────
CREATE TABLE public.broadcast_log (
    broadcast_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    event_id     INTEGER,
    segment      TEXT NOT NULL,          -- 'registered_beneficiaries' | 'volunteers' | 'followers'
    content      TEXT NOT NULL,
    status       TEXT NOT NULL DEFAULT 'pending',  -- pending | sent | failed
    retry_count  INTEGER NOT NULL DEFAULT 0,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT broadcast_log_event_fkey
        FOREIGN KEY (event_id) REFERENCES public.events (event_id) ON DELETE SET NULL
);

-- ── OPERATOR LOGISTICS ────────────────────────────────────────────────────
CREATE TABLE public.event_tasks (
    task_id               INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    event_id              INTEGER NOT NULL,
    title                 TEXT NOT NULL,
    description           TEXT,  -- optional detail shown in the task modal
    role                  TEXT,  -- optional short tag (e.g. "Photography"), distinct from title; used for AI matching
    status                TEXT NOT NULL DEFAULT 'todo',  -- todo | in_progress | done
    needs_help            BOOLEAN NOT NULL DEFAULT false,
    sort_order            INTEGER NOT NULL DEFAULT 0,
    assigned_volunteer_id INTEGER,
    assigned_to_operator  BOOLEAN NOT NULL DEFAULT false,  -- mutually exclusive with assigned_volunteer_id; "the event's own operator is doing this"
    created_at            TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at            TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT event_tasks_event_id_fkey
        FOREIGN KEY (event_id) REFERENCES public.events (event_id) ON DELETE CASCADE,
    CONSTRAINT event_tasks_assigned_volunteer_fkey
        FOREIGN KEY (assigned_volunteer_id) REFERENCES public.volunteers (volunteer_id) ON DELETE SET NULL
);
CREATE INDEX idx_event_tasks_event_id ON public.event_tasks (event_id);
CREATE INDEX idx_event_tasks_assigned_volunteer ON public.event_tasks (assigned_volunteer_id);

-- Volunteers register interest in unassigned tasks; the operator decides who
-- gets assigned. Presence of a row = "I'd like to do this", nothing more —
-- it confers no permission over the task until the operator assigns it.
CREATE TABLE public.task_interests (
    task_id      INTEGER NOT NULL,
    volunteer_id INTEGER NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT task_interests_pkey PRIMARY KEY (task_id, volunteer_id),
    CONSTRAINT task_interests_task_fkey
        FOREIGN KEY (task_id)      REFERENCES public.event_tasks (task_id)     ON DELETE CASCADE,
    CONSTRAINT task_interests_volunteer_fkey
        FOREIGN KEY (volunteer_id) REFERENCES public.volunteers (volunteer_id) ON DELETE CASCADE
);
CREATE INDEX idx_task_interests_task_id      ON public.task_interests (task_id);
CREATE INDEX idx_task_interests_volunteer_id ON public.task_interests (volunteer_id);

-- ============================================================
-- AI configuration
-- ============================================================

-- Singleton row holding the organisation's AI "voice". Every AI call site
-- reads this instead of hardcoding who Passion to Serve is and how it speaks.
-- Holds the VOICE layer only — the prompts themselves stay in the backend
-- under version control, and the output contracts are unreachable from here
-- because editing one silently breaks parsing.
--
-- Global rather than per-operator: six of the eleven AI call sites are
-- triggered by beneficiaries or volunteers and have no operator in scope, and
-- the AI's voice belongs to the organisation rather than to one staff member.
--
-- Deliberately holds no language column — language is a per-user property
-- (see helpers/languages.js and course_notes_translations), not an org one.
CREATE TABLE public.ai_settings (
    id                        INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    org_context               TEXT,     -- who the org is / who it serves; feeds every AI call
    house_rules               TEXT,     -- "always mention if free"; composed BEFORE the output contract so it can't override it
    tone                      TEXT NOT NULL DEFAULT 'warm',    -- warm | neutral | formal
    beneficiary_reading_level TEXT NOT NULL DEFAULT 'simple',  -- simple | standard; only beneficiary-facing features consume it
    updated_by                INTEGER,
    updated_at                TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT ai_settings_tone_check
        CHECK (tone IN ('warm', 'neutral', 'formal')),
    CONSTRAINT ai_settings_reading_level_check
        CHECK (beneficiary_reading_level IN ('simple', 'standard')),
    CONSTRAINT ai_settings_updated_by_fkey
        FOREIGN KEY (updated_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL
);
