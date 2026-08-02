-- ============================================================
-- Seed: one ready-to-end event for exercising the certificate flow.
--
-- Creates a past skill-enhancement workshop owned by Bryan with:
--   * 2 participants marked PRESENT      -> will receive certificates
--   * 1 participant NOT marked present   -> exercises the "will receive
--                                           nothing" warning in the dialog
--   * 2 assigned volunteers              -> exercises the hours half, which
--                                           had never been run against live
--                                           data (the test events had none)
--
-- category = 'skill_enhancement', so the certificate checkbox starts TICKED —
-- the case a participation certificate is actually for.
--
-- Safe to re-run: removes its own rows first, so you can end the event, re-run
-- this, and end it again from a clean slate.
--
-- To remove entirely:
--   DELETE FROM events       WHERE title = '[Seed] Computer Basics Workshop';
--   DELETE FROM beneficiaries WHERE email LIKE 'seed.cert.%@example.invalid';
--   DELETE FROM volunteers    WHERE email LIKE 'seed.cert.%@example.invalid';
-- ============================================================

-- Clean up any previous run. Certificates, registrations and assignments all
-- cascade from the event, so this genuinely resets the scenario.
DELETE FROM public.events        WHERE title = '[Seed] Computer Basics Workshop';
DELETE FROM public.beneficiaries WHERE email LIKE 'seed.cert.%@example.invalid';
DELETE FROM public.volunteers    WHERE email LIKE 'seed.cert.%@example.invalid';

-- ── The event ─────────────────────────────────────────────────────────────
-- Started 3 hours ago and ended 1 hour ago, so End Event is enabled and the
-- certificates are dated realistically rather than in the future.
INSERT INTO public.events
    (operator_id, title, subheader, description, location, category,
     start_ts, end_ts, max_signups, num_signups, is_published, published_at)
SELECT
    o.operator_id,
    '[Seed] Computer Basics Workshop',
    'Mouse, keyboard and email for absolute beginners',
    'A hands-on session covering how to use a mouse and keyboard, save a file, and send an email. No experience needed — everything is explained from the very beginning.',
    'RECHARGE Centre, Sembawang',
    'skill_enhancement',
    NOW() - interval '3 hours',
    NOW() - interval '1 hour',
    25, 3, true, NOW() - interval '7 days'
FROM public.operators o
WHERE o.email = 'bryantan65@gmail.com'
LIMIT 1;

-- ── Participants ──────────────────────────────────────────────────────────
INSERT INTO public.beneficiaries (email, name, phone, profile_completed) VALUES
    ('seed.cert.1@example.invalid', 'Aminul Islam',   '+6580000001', true),
    ('seed.cert.2@example.invalid', 'Rahim Sheikh',   '+6580000002', true),
    ('seed.cert.3@example.invalid', 'Kumar Selvam',   '+6580000003', true);

-- Two present, one absent. The absent one is the point: the End Event dialog
-- should warn that 1 registered person will receive nothing, which is the
-- operator's last chance to notice they forgot to take attendance.
INSERT INTO public.registrations (beneficiary_id, event_id, present, attendance_updated)
SELECT b.beneficiary_id, e.event_id,
       (b.email <> 'seed.cert.3@example.invalid'),
       CASE WHEN b.email <> 'seed.cert.3@example.invalid' THEN NOW() - interval '2 hours' END
FROM public.beneficiaries b
CROSS JOIN public.events e
WHERE b.email LIKE 'seed.cert.%@example.invalid'
  AND e.title = '[Seed] Computer Basics Workshop';

-- ── Volunteers ────────────────────────────────────────────────────────────
-- Neither has hours yet, so both should receive the 2h event duration on
-- release — and receive it exactly once no matter how often you press the
-- button.
INSERT INTO public.volunteers (email, name, phone, skills, languages) VALUES
    ('seed.cert.v1@example.invalid', 'Siti Nurhaliza', '+6580000011',
     ARRAY['Teaching','Patience with Beginners'], ARRAY['English','Malay']),
    ('seed.cert.v2@example.invalid', 'Daniel Lim',     '+6580000012',
     ARRAY['IT Support','Teaching'],               ARRAY['English','Mandarin']);

INSERT INTO public.volunteer_assignments (volunteer_id, event_id, status, role)
SELECT v.volunteer_id, e.event_id, 'confirmed', 'Session Helper'
FROM public.volunteers v
CROSS JOIN public.events e
WHERE v.email LIKE 'seed.cert.v%@example.invalid'
  AND e.title = '[Seed] Computer Basics Workshop';
