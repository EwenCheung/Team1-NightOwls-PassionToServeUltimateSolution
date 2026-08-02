-- ── VOLUNTEER BADGE SYSTEM ────────────────────────────────────────────────

CREATE TABLE public.badge_definitions (
  badge_key   TEXT    PRIMARY KEY,
  group_name  TEXT    NOT NULL,
  label       TEXT    NOT NULL,
  description TEXT    NOT NULL,
  icon        TEXT    NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE public.volunteer_badges (
  volunteer_id  INTEGER NOT NULL REFERENCES public.volunteers  (volunteer_id) ON DELETE CASCADE,
  badge_key     TEXT    NOT NULL REFERENCES public.badge_definitions (badge_key)  ON DELETE CASCADE,
  earned_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  context_json  JSONB,
  PRIMARY KEY (volunteer_id, badge_key)
);

CREATE INDEX idx_volunteer_badges_volunteer ON public.volunteer_badges (volunteer_id);

-- ── SEED badge_definitions ────────────────────────────────────────────────

INSERT INTO public.badge_definitions (badge_key, group_name, label, description, icon, sort_order) VALUES
  -- Hours
  ('hours_1',    'hours', 'First Step',   'Completed your first volunteer hour',    '🌱', 1),
  ('hours_10',   'hours', '10 Hours',     'Volunteered 10 hours total',             '⏱️',  2),
  ('hours_25',   'hours', '25 Hours',     'Volunteered 25 hours total',             '⭐', 3),
  ('hours_50',   'hours', '50 Hours',     'Volunteered 50 hours total',             '🌟', 4),
  ('hours_100',  'hours', '100 Hours',    'Volunteered 100 hours total',            '💯', 5),
  ('hours_200',  'hours', '200 Hours',    'Volunteered 200 hours total',            '🏅', 6),

  -- Consistency (rolling window)
  ('consistency_1m', 'consistency', 'One Month Regular',   'Volunteered across 4 consecutive calendar weeks',  '📅', 1),
  ('consistency_2m', 'consistency', 'Two Month Regular',   'Volunteered across 8 consecutive calendar weeks',  '🗓️',  2),
  ('consistency_3m', 'consistency', 'Three Month Regular', 'Volunteered across 12 consecutive calendar weeks', '📆', 3),
  ('consistency_6m', 'consistency', 'Half Year Regular',   'Volunteered across 24 consecutive calendar weeks', '🎖️',  4),

  -- Streak
  ('streak_2w',  'streak', 'On a Roll',        '2-week volunteering streak',  '🔥',   1),
  ('streak_4w',  'streak', 'Month Streak',     '4-week volunteering streak',  '🔥🔥', 2),
  ('streak_8w',  'streak', 'Two Month Streak', '8-week volunteering streak',  '🔥🔥🔥', 3),
  ('streak_12w', 'streak', 'Quarter Streak',   '12-week volunteering streak', '🏆',   4),

  -- First times
  ('first_event',        'first_times', 'First Event',        'Completed your very first shift',                           '🎉', 1),
  ('new_role',           'first_times', 'New Role',           'Took on a different volunteer role',                        '🎭', 2),
  ('jack_of_all_trades', 'first_times', 'Jack of All Trades', 'Volunteered across all three event types',                  '🃏', 3),

  -- Depth
  ('distribution_regular', 'depth', 'Distribution Regular',      '5 distribution event shifts completed',         '📦',   1),
  ('wellness_regular',     'depth', 'Wellness Regular',          '5 wellness event shifts completed',             '🧘',   2),
  ('skill_regular',        'depth', 'Skill-Enhancement Regular', '5 skill-enhancement event shifts completed',    '📚',   3),
  ('distribution_pro',     'depth', 'Distribution Pro',          '15 distribution event shifts completed',        '📦✨', 4),
  ('wellness_pro',         'depth', 'Wellness Pro',              '15 wellness event shifts completed',            '🧘✨', 5),
  ('skill_pro',            'depth', 'Skill-Enhancement Pro',     '15 skill-enhancement event shifts completed',   '📚✨', 6),

  -- Tenure
  ('member_6m', 'tenure', '6-Month Member', 'Been part of the community for 6 months', '🌿', 1),
  ('member_1y', 'tenure', '1-Year Member',  'Been part of the community for 1 year',   '🌳', 2),
  ('member_2y', 'tenure', '2-Year Member',  'Been part of the community for 2 years',  '🌲', 3),

  -- Comeback
  ('welcome_back', 'comeback', 'Welcome Back', 'Returned to volunteer after a break', '💛', 1);
