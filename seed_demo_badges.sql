-- Seed demo badges for volunteer_id=4 (Dev Volunteer, dev@example.com)
-- Run once: seeds 15 past events, completed assignments, and certificates
-- to trigger most badge groups for demo purposes.

BEGIN;

-- Backdate Dev Volunteer's join date so tenure badges fire
UPDATE volunteers
SET created_at = '2025-12-02 08:00:00+00'
WHERE volunteer_id = 4;

-- ── Phase 1: March–April 2026 (7 events before a break) ─────────────────
-- Gap between Phase 1 and Phase 2 is ~57 days → triggers welcome_back badge

INSERT INTO events (operator_id, title, category, start_ts, end_ts, description)
VALUES
  (6, '[Demo] Distribution Drive 1',     'distribution',    '2026-03-01 09:00:00+00', '2026-03-01 13:00:00+00', 'Demo event'),
  (6, '[Demo] Wellness Session 1',        'wellness',        '2026-03-08 09:00:00+00', '2026-03-08 12:00:00+00', 'Demo event'),
  (6, '[Demo] Skills Workshop 1',         'skill_enhancement','2026-03-15 09:00:00+00','2026-03-15 12:00:00+00', 'Demo event'),
  (6, '[Demo] Distribution Drive 2',     'distribution',    '2026-03-22 09:00:00+00', '2026-03-22 13:00:00+00', 'Demo event'),
  (6, '[Demo] Skills Workshop 2',         'skill_enhancement','2026-03-29 09:00:00+00','2026-03-29 12:00:00+00', 'Demo event'),
  (6, '[Demo] Wellness Session 2',        'wellness',        '2026-04-05 09:00:00+00', '2026-04-05 12:00:00+00', 'Demo event'),
  (6, '[Demo] Skills Workshop 3',         'skill_enhancement','2026-04-12 09:00:00+00','2026-04-12 12:00:00+00', 'Demo event')
RETURNING event_id;

-- ── Phase 2: June–July 2026 (8 consecutive weeks = streak_8w + consistency_2m) ──

INSERT INTO events (operator_id, title, category, start_ts, end_ts, description)
VALUES
  (6, '[Demo] Distribution Drive 3',     'distribution',    '2026-06-08 09:00:00+00', '2026-06-08 13:00:00+00', 'Demo event'),
  (6, '[Demo] Wellness Session 3',        'wellness',        '2026-06-15 09:00:00+00', '2026-06-15 12:00:00+00', 'Demo event'),
  (6, '[Demo] Skills Workshop 4',         'skill_enhancement','2026-06-22 09:00:00+00','2026-06-22 12:00:00+00', 'Demo event'),
  (6, '[Demo] Distribution Drive 4',     'distribution',    '2026-06-29 09:00:00+00', '2026-06-29 13:00:00+00', 'Demo event'),
  (6, '[Demo] Wellness Session 4',        'wellness',        '2026-07-06 09:00:00+00', '2026-07-06 12:00:00+00', 'Demo event'),
  (6, '[Demo] Skills Workshop 5',         'skill_enhancement','2026-07-13 09:00:00+00','2026-07-13 12:00:00+00', 'Demo event'),
  (6, '[Demo] Distribution Drive 5',     'distribution',    '2026-07-20 09:00:00+00', '2026-07-20 13:00:00+00', 'Demo event'),
  (6, '[Demo] Wellness Session 5',        'wellness',        '2026-07-27 09:00:00+00', '2026-07-27 12:00:00+00', 'Demo event')
RETURNING event_id;

-- ── Completed assignments for all 15 demo events ─────────────────────────
-- Roles are varied so new_role badge triggers (≥2 distinct roles)

INSERT INTO volunteer_assignments (volunteer_id, event_id, status, role, assigned_at)
SELECT
  4,
  e.event_id,
  'completed',
  CASE e.category
    WHEN 'distribution'    THEN (ARRAY['Packing helper','Logistics support','Driver','Team lead'])[((row_number() OVER (ORDER BY e.start_ts) - 1) % 4) + 1]
    WHEN 'wellness'        THEN (ARRAY['Wellness assistant','Session coordinator','Facilitator'])[((row_number() OVER (ORDER BY e.start_ts) - 1) % 3) + 1]
    WHEN 'skill_enhancement' THEN (ARRAY['Course facilitator','Course assistant'])[((row_number() OVER (ORDER BY e.start_ts) - 1) % 2) + 1]
  END,
  e.start_ts
FROM events e
WHERE e.title LIKE '[Demo]%'
ON CONFLICT (volunteer_id, event_id) DO NOTHING;

-- ── Certificates (hours) for all 15 demo events ──────────────────────────
-- 3 hrs per event × 15 = 45 hrs. Combined with existing 15.5 hrs → 60.5 hrs total
-- Unlocks: hours_1, hours_10, hours_25, hours_50  (in-progress: hours_100)

INSERT INTO certificates (volunteer_id, event_id, hours, issued_at)
SELECT
  4,
  e.event_id,
  3,
  e.end_ts
FROM events e
WHERE e.title LIKE '[Demo]%'
ON CONFLICT DO NOTHING;

COMMIT;
