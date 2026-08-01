# Volunteer Badge System — PLAN

## Why it's worth building

Volunteers join for certificates, school requirements, or personal interest. Once the certificate is obtained, there's little pull to keep returning. A badge system creates personal milestones that make a volunteer's own journey visible — not a leaderboard (which would turn volunteering into a competition), but a record of how far they've come.

This directly supports volunteer retention, which matters because volunteers are already scarce (named in the product thesis). Getting more repeat appearances from existing volunteers is cheaper than recruiting new ones.

## Design principle

**Self vs. self, always.** Every badge tracks the volunteer against their own history — no ranks, no comparisons, no percentiles. A volunteer who has 10 hours sees exactly the same badge display as one with 100; they're just at a different point in their own journey.

Streaks are shown as current + personal best — so a broken streak becomes "beat your best" motivation, not shame.

---

## Badge catalogue

### Group 1 — Hour milestones
Awarded whenever total hours cross a threshold. Progressive: once earned, always displayed.

| Badge | Threshold |
|---|---|
| First Step | 1 hour |
| 10 Hours | 10 hrs |
| 25 Hours | 25 hrs |
| 50 Hours | 50 hrs |
| 100 Hours | 100 hrs |
| 200 Hours | 200 hrs |
| …and so on, every 100 after 100 |

Between milestones: a lightweight progress bar (e.g. "18 / 25 hrs to next badge") so the volunteer always knows how close they are.

### Group 2 — Consistency (rolling windows)
Awarded for volunteering at least once in each of the N consecutive calendar weeks within a rolling window. These check "did I show up regularly?" not "did I never miss a week?".

| Badge | Condition |
|---|---|
| One Month Regular | Volunteered in ≥4 of any 4 consecutive calendar weeks |
| Two Month Regular | Volunteered in ≥8 of any 8 consecutive calendar weeks |
| Three Month Regular | Volunteered in ≥12 of any 12 consecutive calendar weeks |
| Half Year Regular | Volunteered in ≥24 of any 24 consecutive calendar weeks |

### Group 3 — Weekly streak
A streak counts how many consecutive ISO calendar weeks (Mon–Sun) the volunteer attended at least one event.

- **Current streak** — weeks up to and including the current week
- **Personal best** — longest ever streak
- Both are always shown side by side

Streak badges: awarded at 2, 4, 8, 12 weeks. Earning a higher badge implicitly includes all lower ones.

### Group 4 — First times (one-time feel-good moments)
| Badge | Condition |
|---|---|
| First Event | Completed first shift ever |
| New Role | Completed a shift in a role not previously held |
| Jack of All Trades | Completed shifts in all three event categories (distribution, wellness, skill_enhancement) |

### Group 5 — Depth (niche mastery)
For volunteers who find their niche and keep showing up for it.

| Badge | Condition |
|---|---|
| Distribution Regular | 5 distribution event shifts completed |
| Wellness Regular | 5 wellness event shifts completed |
| Skill-Enhancement Regular | 5 skill_enhancement event shifts completed |
| Distribution Pro | 15 of one category |
| (same for Wellness Pro, Skill-Enhancement Pro) |

### Group 6 — Tenure
| Badge | Condition |
|---|---|
| 6-Month Member | Account created ≥ 6 months ago AND at least 1 completed shift |
| 1-Year Member | 1 year since joining, at least 1 shift |
| 2-Year Member | 2 years since joining, at least 1 shift |

### Group 7 — Comeback
| Badge | Condition |
|---|---|
| Welcome Back | Returned and completed a shift after a gap of ≥8 weeks with no activity |

Displayed positively ("You came back! Here's a badge") — no guilt language.

---

## Implementation phases

### Phase 1 — Data model + badge computation API
- New Supabase tables: `badge_definitions`, `volunteer_badges`
- Server-side computation endpoint: `GET /volunteer/badges` — computes all badge states (earned/locked/in-progress) from existing data (certificates + volunteer_assignments + volunteers.created_at)
- No new writes needed for Phase 1; all logic is derived from existing tables

### Phase 2 — Frontend: Badges section on HoursCertificates page
- Add a "Your Badges" section below the summary on `HoursCertificates.vue`
- Earned badges: full colour + name + earned date
- In-progress badges: greyed out + progress indicator (e.g. "3/5 shifts")
- Locked/mystery badges: shown as `?` with just a hint label — reveal only once earned (so there's something to discover)
- Streak widget: current streak + personal best, displayed prominently near the top

### Phase 3 — In-app notification on new badge earned
- On page load, diff the earned badges against the last-seen state (stored in localStorage per volunteer)
- Show a toast/modal: "You've earned a new badge — [name]!"
- One notification per new badge, not batched
