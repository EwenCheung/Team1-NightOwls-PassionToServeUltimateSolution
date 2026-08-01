# Volunteer Badge System — SPEC

## Scope

**In scope:**
- Badge definitions stored in DB (`badge_definitions` table)
- Badge earned state stored in DB (`volunteer_badges` table)
- Server-side computation of all badge states from existing data
- `GET /volunteer/badges` API endpoint
- Badges section on `HoursCertificates.vue`
- Streak widget (current + personal best)
- Progress bar to next hour-milestone badge
- New-badge notification toast on page load (localStorage diff)

**Out of scope:**
- Push notifications / email for badge earned
- Operator visibility into volunteer badges
- Badge sharing / export
- Leaderboards or any cross-volunteer comparison
- Animated badge unlock sequences (nice-to-have, future)

---

## Data model

### `badge_definitions`

```sql
CREATE TABLE public.badge_definitions (
  badge_key        TEXT PRIMARY KEY,          -- e.g. 'hours_10', 'streak_4w', 'first_event'
  group_name       TEXT NOT NULL,             -- 'hours' | 'consistency' | 'streak' | 'first_times' | 'depth' | 'tenure' | 'comeback'
  label            TEXT NOT NULL,             -- Display name: "10 Hours"
  description      TEXT NOT NULL,             -- What it means: "Volunteered 10 hours total"
  icon             TEXT NOT NULL,             -- Emoji or icon identifier used in the UI
  sort_order       INTEGER NOT NULL DEFAULT 0 -- Within-group display order
);
```

Seeded once at migration time — never written to by application code.

### `volunteer_badges`

```sql
CREATE TABLE public.volunteer_badges (
  volunteer_id  INTEGER NOT NULL REFERENCES public.volunteers (volunteer_id) ON DELETE CASCADE,
  badge_key     TEXT    NOT NULL REFERENCES public.badge_definitions (badge_key) ON DELETE CASCADE,
  earned_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  context_json  JSONB,   -- optional: e.g. { "event_id": 42, "total_hours": 10 }
  PRIMARY KEY (volunteer_id, badge_key)
);
CREATE INDEX idx_volunteer_badges_volunteer ON public.volunteer_badges (volunteer_id);
```

---

## Badge computation logic

All badge computation happens server-side in `backend/models/volunteer/badges.model.js`. The model runs the relevant queries and returns a structured payload — no badge logic lives in the frontend.

### Inputs (all fetched in one pass per request)
- `certificates` rows for this volunteer → total hours, per-event hours, event dates
- `volunteer_assignments` rows (status = 'completed') → roles held, events attended
- `events` joined to assignments → categories attended (distribution/wellness/skill_enhancement)
- `volunteers.created_at` → tenure calculation
- `volunteer_badges` rows already persisted → what's already been awarded

### Hour milestone badges
```
total_hours = SUM(certificates.hours)
For each threshold in [1, 10, 25, 50, 100, 200, 300, ...]:
  if total_hours >= threshold AND not already earned → INSERT into volunteer_badges
```

### Consistency badges
```
weeks_with_activity = SET of ISO year-week strings where volunteer has ≥1 completed shift
For window_size in [4, 8, 12, 24]:
  sliding window over all calendar weeks since created_at:
    if any contiguous window of window_size has all weeks in weeks_with_activity → earned
```

### Weekly streak
```
weeks_with_activity sorted ascending
current_streak: count consecutive weeks ending at current ISO week
personal_best_streak: max consecutive run in the full history
```
Streaks are not stored as badges — they are computed and returned as metadata in the API response alongside the badge list.

### First-time badges
- `first_event`: `COUNT(completed assignments) >= 1`
- `new_role`: `COUNT(DISTINCT role FROM completed assignments) >= 2` (i.e. they've held more than one role)
- `jack_of_all_trades`: `SET(categories from completed events) = {'distribution', 'wellness', 'skill_enhancement'}`

### Depth badges
```
For each category in ['distribution', 'wellness', 'skill_enhancement']:
  count = COUNT of completed assignments joined to events of that category
  if count >= 5  → award "{category}_regular"
  if count >= 15 → award "{category}_pro"
```

### Tenure badges
```
months_since_joined = months between volunteers.created_at and NOW()
has_any_shift = COUNT(completed assignments) >= 1
if months >= 6  AND has_any_shift → award '6_month_member'
if months >= 12 AND has_any_shift → award '1_year_member'
if months >= 24 AND has_any_shift → award '2_year_member'
```

### Comeback badge
```
Sort completed shifts by event date ascending.
Find any gap between consecutive shift dates >= 56 days (8 weeks).
If such a gap exists AND there is a shift after the gap → award 'welcome_back'
```

---

## API

### `GET /volunteer/badges`

**Response:**
```json
{
  "badges": [
    {
      "badge_key": "hours_10",
      "group_name": "hours",
      "label": "10 Hours",
      "description": "Volunteered 10 hours total",
      "icon": "⏱️",
      "earned": true,
      "earned_at": "2025-03-12T08:00:00Z",
      "sort_order": 2
    },
    {
      "badge_key": "hours_25",
      "group_name": "hours",
      "label": "25 Hours",
      "description": "Volunteered 25 hours total",
      "icon": "⭐",
      "earned": false,
      "earned_at": null,
      "progress": { "current": 18, "target": 25 },
      "sort_order": 3
    }
  ],
  "streak": {
    "current_weeks": 3,
    "personal_best_weeks": 7
  },
  "next_hour_milestone": {
    "target": 25,
    "current": 18
  }
}
```

- Badges not yet earned are included in the response (so the frontend can show locked/mystery states)
- `progress` is only included for badges where a meaningful partial count exists (hours, depth)
- The endpoint also runs the computation and writes any newly-earned badges to `volunteer_badges` as a side effect

---

## UI states

### Badge card — earned
- Full colour icon + label + earned date ("Earned 12 Mar 2025")

### Badge card — in progress (has `progress` field)
- Greyed icon + label + progress bar or fraction ("18 / 25 hrs")

### Badge card — locked/mystery
- `?` icon, dim background, hint text only ("Earn this by volunteering consistently")
- No label — the name is revealed only when earned

### Streak widget
```
🔥 Current streak: 3 weeks   |   🏆 Personal best: 7 weeks
```
Positioned at the top of the badges section. Always shown (even if both are 0).

### Progress to next hour badge
A small bar just below the hours summary:
```
18 / 25 hrs to next badge ████████████░░░░
```

### New-badge toast
On page load, compare earned badges from API response against `localStorage.getItem('seen_badges_<volunteer_id>')`.
For each badge in the API response that is earned but not in the seen set: show a toast notification "You earned a new badge: [label]!".
After showing, update localStorage with the full earned set.
Only one toast at a time (queue them if multiple).

---

## Seed data

`badge_definitions` rows to insert at migration:

| badge_key | group_name | label | description | icon | sort_order |
|---|---|---|---|---|---|
| hours_1 | hours | First Step | Completed your first volunteer hour | 🌱 | 1 |
| hours_10 | hours | 10 Hours | Volunteered 10 hours total | ⏱️ | 2 |
| hours_25 | hours | 25 Hours | Volunteered 25 hours total | ⭐ | 3 |
| hours_50 | hours | 50 Hours | Volunteered 50 hours total | 🌟 | 4 |
| hours_100 | hours | 100 Hours | Volunteered 100 hours total | 💯 | 5 |
| hours_200 | hours | 200 Hours | Volunteered 200 hours total | 🏅 | 6 |
| consistency_1m | consistency | One Month Regular | Volunteered in 4 consecutive weeks | 📅 | 1 |
| consistency_2m | consistency | Two Month Regular | Volunteered in 8 consecutive weeks | 🗓️ | 2 |
| consistency_3m | consistency | Three Month Regular | Volunteered in 12 consecutive weeks | 📆 | 3 |
| consistency_6m | consistency | Half Year Regular | Volunteered in 24 consecutive weeks | 🎖️ | 4 |
| streak_2w | streak | On a Roll | 2-week volunteering streak | 🔥 | 1 |
| streak_4w | streak | Month Streak | 4-week volunteering streak | 🔥🔥 | 2 |
| streak_8w | streak | Two Month Streak | 8-week volunteering streak | 🔥🔥🔥 | 3 |
| streak_12w | streak | Quarter Streak | 12-week volunteering streak | 🏆 | 4 |
| first_event | first_times | First Event | Completed your very first shift | 🎉 | 1 |
| new_role | first_times | New Role | Took on a different volunteer role | 🎭 | 2 |
| jack_of_all_trades | first_times | Jack of All Trades | Volunteered across all three event types | 🃏 | 3 |
| distribution_regular | depth | Distribution Regular | 5 distribution event shifts completed | 📦 | 1 |
| wellness_regular | depth | Wellness Regular | 5 wellness event shifts completed | 🧘 | 2 |
| skill_regular | depth | Skill-Enhancement Regular | 5 skill-enhancement event shifts completed | 📚 | 3 |
| distribution_pro | depth | Distribution Pro | 15 distribution event shifts completed | 📦✨ | 4 |
| wellness_pro | depth | Wellness Pro | 15 wellness event shifts completed | 🧘✨ | 5 |
| skill_pro | depth | Skill-Enhancement Pro | 15 skill-enhancement event shifts completed | 📚✨ | 6 |
| member_6m | tenure | 6-Month Member | Been part of the community for 6 months | 🌿 | 1 |
| member_1y | tenure | 1-Year Member | Been part of the community for 1 year | 🌳 | 2 |
| member_2y | tenure | 2-Year Member | Been part of the community for 2 years | 🌲 | 3 |
| welcome_back | comeback | Welcome Back | Returned to volunteer after a break | 💛 | 1 |
