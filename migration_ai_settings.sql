-- ============================================================
-- AI configuration settings — lets Passion to Serve own how their AI speaks.
--
-- Eleven AI call sites currently hardcode their persona, their tone, and their
-- knowledge of who this nonprofit is. The exact string
-- "(Passion to Serve, running events for migrant workers in Singapore)"
-- appears in FIVE separate prompts, and a paraphrase of "many readers are not
-- fluent English speakers, write simply and warmly" appears in THREE. None of
-- it is changeable without a developer, a code edit and a deploy — which is an
-- adoption problem, because the nonprofit has no developer after the hackathon.
--
-- This table moves only the VOICE layer of those prompts into data. It does
-- NOT hold the prompts themselves: those stay hardcoded in the backend, under
-- version control and code review, exactly as they are today. Every column
-- here is an override on top of a working default, so applying this migration
-- changes no behaviour until somebody edits a setting.
--
-- The output contracts (the "respond with ONLY this JSON" clauses) are
-- deliberately unreachable from here — editing one silently breaks parsing.
-- house_rules is composed BEFORE the contract so it can shape the writing but
-- cannot override the required output format.
--
-- See docs/feature/ai-config-settings/PLAN.md for the reasoning.
--
-- Safe to re-run.
-- ============================================================

-- Singleton. The AI's voice belongs to the organisation, not to one staff
-- member: six of the eleven call sites are triggered by beneficiaries or
-- volunteers and have no operator in scope at all, so a per-operator table
-- would need a global fallback anyway. CHECK (id = 1) enforces the singleton
-- in the database rather than by convention.
--
-- Note what is deliberately absent: no language column. Language is a
-- per-user property, already handled three layers deep (useAiTeacherChat binds
-- it to the UI locale, aiNotes.js takes a `lang`, course_notes_translations
-- stores per-language copies). A global default would be a fourth source of
-- truth and could not serve a Bengali reader and a Tamil reader at once.
CREATE TABLE IF NOT EXISTS public.ai_settings (
    id                        INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),

    -- Free text. Who this organisation is, who it serves, anything the AI
    -- should know. Feeds every AI call site; the highest-leverage field here.
    org_context               TEXT,

    -- Free text. "Always mention if an event is free." "Never promise that
    -- transport is provided." The escape hatch for things we would never guess.
    house_rules               TEXT,

    tone                      TEXT NOT NULL DEFAULT 'warm',
    beneficiary_reading_level TEXT NOT NULL DEFAULT 'simple',

    updated_by                INTEGER,
    updated_at                TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),

    CONSTRAINT ai_settings_tone_check
        CHECK (tone IN ('warm', 'neutral', 'formal')),
    CONSTRAINT ai_settings_reading_level_check
        CHECK (beneficiary_reading_level IN ('simple', 'standard')),
    CONSTRAINT ai_settings_updated_by_fkey
        FOREIGN KEY (updated_by) REFERENCES public.operators (operator_id) ON DELETE SET NULL
);

-- Seeded with a real description rather than NULL. A blank textarea is a
-- textarea nobody edits; a populated one gets tweaked. house_rules is left
-- empty on purpose — it should read as "add your own", not as a field with
-- our guesses already in it.
INSERT INTO public.ai_settings (id, org_context, house_rules, tone, beneficiary_reading_level)
VALUES (
    1,
    'Passion to Serve is a nonprofit in Singapore that runs events with and for its community '
    || '- the workers who help build and care for this city. We run three kinds of programme: '
    || 'distribution of pre-loved items, wellness sessions (yoga, zumba, meditation), and '
    || 'skill-enhancement courses (computer literacy, language literacy, financial literacy). '
    || 'Many community members are reading in their second or third language. Our volunteers '
    || 'join for a certificate, a school requirement, or personal interest.',
    NULL,
    'warm',
    'simple'
)
ON CONFLICT (id) DO NOTHING;

-- The seed above cannot fix an existing row (ON CONFLICT DO NOTHING), and this
-- table was already applied to the shared project with the earlier wording:
-- "runs events for migrant workers ... Our beneficiaries are migrant workers".
-- That text is fed into every AI call site, so leaving it would have quietly
-- reinstated vocabulary the platform deliberately stopped using - naming the
-- people served by deficit rather than by belonging.
--
-- Guarded on the old phrasing so it only ever rewrites the untouched seed. If
-- an operator has since written their own description, they keep it: their
-- words are theirs, and silently overwriting them would be worse than the
-- wording we are fixing.
UPDATE public.ai_settings
SET org_context = 'Passion to Serve is a nonprofit in Singapore that runs events with and for its community '
    || '- the workers who help build and care for this city. We run three kinds of programme: '
    || 'distribution of pre-loved items, wellness sessions (yoga, zumba, meditation), and '
    || 'skill-enhancement courses (computer literacy, language literacy, financial literacy). '
    || 'Many community members are reading in their second or third language. Our volunteers '
    || 'join for a certificate, a school requirement, or personal interest.'
WHERE id = 1
  AND org_context LIKE '%migrant workers%';
