import { sql } from '../../helpers/db.js';

// Returns the ISO year-week string "YYYY-WW" for a given Date.
function isoYearWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-${String(week).padStart(2, '0')}`;
}

// Returns the set of ISO year-week strings that have at least one completed shift.
function buildWeekSet(completedShifts) {
  const set = new Set();
  for (const shift of completedShifts) {
    if (shift.event_date) set.add(isoYearWeek(new Date(shift.event_date)));
  }
  return set;
}

// Produces a sorted array of all ISO year-week strings from startDate to endDate (inclusive).
function allWeeksBetween(startDate, endDate) {
  const weeks = [];
  const d = new Date(startDate);
  // Align to Monday of the start week
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  while (d <= endDate) {
    weeks.push(isoYearWeek(d));
    d.setDate(d.getDate() + 7);
  }
  return weeks;
}

// Finds the longest consecutive run in sortedWeeks that are present in weekSet.
// noShowWeekSet weeks are treated as neutral — they don't count toward the streak
// but don't break it either (streak freeze).
function longestConsecutiveRun(sortedWeeks, weekSet, noShowWeekSet = new Set()) {
  let best = 0;
  let current = 0;
  for (const w of sortedWeeks) {
    if (weekSet.has(w)) {
      current++;
      if (current > best) best = current;
    } else if (noShowWeekSet.has(w)) {
      // frozen week: neutral, skip without resetting
    } else {
      current = 0;
    }
  }
  return best;
}

// Computes current streak counting backwards from the most recent completed week.
// The current ISO week is skipped if no activity yet — it's still in progress.
// No-show weeks are frozen: skipped without breaking the streak.
function currentStreak(sortedAllWeeks, weekSet, noShowWeekSet = new Set()) {
  const currentWeek = isoYearWeek(new Date());
  let count = 0;
  for (let i = sortedAllWeeks.length - 1; i >= 0; i--) {
    const w = sortedAllWeeks[i];
    if (w > currentWeek) continue;
    if (w === currentWeek && !weekSet.has(w)) continue; // week in progress, don't break
    if (weekSet.has(w)) {
      count++;
    } else if (noShowWeekSet.has(w)) {
      continue; // frozen week, skip without breaking
    } else {
      break;
    }
  }
  return count;
}

// Checks if any contiguous window of `windowSize` weeks all appear in weekSet.
function hasConsistencyWindow(sortedAllWeeks, weekSet, windowSize) {
  for (let i = 0; i <= sortedAllWeeks.length - windowSize; i++) {
    let allPresent = true;
    for (let j = 0; j < windowSize; j++) {
      if (!weekSet.has(sortedAllWeeks[i + j])) { allPresent = false; break; }
    }
    if (allPresent) return true;
  }
  return false;
}

export async function getBadges(volunteer_id) {
  // ── Fetch all data in parallel ──────────────────────────────────────────
  const [
    definitions,
    alreadyEarned,
    volunteerRow,
    completedShifts,
    certs,
    noShowRows,
  ] = await Promise.all([
    sql`SELECT * FROM badge_definitions ORDER BY group_name, sort_order`,

    sql`SELECT badge_key, earned_at FROM volunteer_badges WHERE volunteer_id = ${volunteer_id}`,

    sql`SELECT created_at FROM volunteers WHERE volunteer_id = ${volunteer_id}`,

    sql`
      SELECT
        va.role,
        e.start_ts  AS event_date,
        e.category
      FROM volunteer_assignments va
      JOIN events e ON e.event_id = va.event_id
      WHERE va.volunteer_id = ${volunteer_id}
        AND va.status = 'completed'
      ORDER BY e.start_ts ASC
    `,

    sql`SELECT hours FROM certificates WHERE volunteer_id = ${volunteer_id}`,

    // No-shows: completed assignment but no certificate issued (operator gave 0 hours)
    sql`
      SELECT e.start_ts AS event_date
      FROM volunteer_assignments va
      JOIN events e ON e.event_id = va.event_id
      LEFT JOIN certificates c
        ON c.volunteer_id = va.volunteer_id AND c.event_id = va.event_id
      WHERE va.volunteer_id = ${volunteer_id}
        AND va.status = 'completed'
        AND e.end_ts < NOW()
        AND c.certificate_id IS NULL
      ORDER BY e.start_ts ASC
    `,
  ]);

  const earnedMap = new Map(alreadyEarned.map(r => [r.badge_key, r.earned_at]));
  const joinedAt = volunteerRow[0]?.created_at ? new Date(volunteerRow[0].created_at) : new Date();
  const now = new Date();

  // ── Derived metrics ──────────────────────────────────────────────────────
  const totalHours = certs.reduce((sum, r) => sum + Number(r.hours || 0), 0);
  const completedCount = completedShifts.length;
  const rolesHeld = new Set(completedShifts.map(s => s.role).filter(Boolean));
  const categoriesAttended = new Set(completedShifts.map(s => s.category).filter(Boolean));

  const categoryCount = { distribution: 0, wellness: 0, skill_enhancement: 0 };
  for (const s of completedShifts) {
    if (s.category && categoryCount[s.category] !== undefined) categoryCount[s.category]++;
  }

  const weekSet = buildWeekSet(completedShifts);
  const noShowWeekSet = buildWeekSet(noShowRows);
  const noShowCount = noShowRows.length;
  const sortedAllWeeks = allWeeksBetween(joinedAt, now);
  const currentStreakWeeks = currentStreak(sortedAllWeeks, weekSet, noShowWeekSet);
  const personalBestWeeks = longestConsecutiveRun(sortedAllWeeks, weekSet, noShowWeekSet);

  const monthsSinceJoined = (now - joinedAt) / (1000 * 60 * 60 * 24 * 30.44);

  // Comeback: any gap of ≥56 days between consecutive completed shift dates
  let hasComeback = false;
  if (completedShifts.length >= 2) {
    for (let i = 1; i < completedShifts.length; i++) {
      const gap = new Date(completedShifts[i].event_date) - new Date(completedShifts[i - 1].event_date);
      if (gap >= 56 * 24 * 60 * 60 * 1000) { hasComeback = true; break; }
    }
  }

  // ── Badge eligibility map ────────────────────────────────────────────────
  const eligible = {
    hours_1:    totalHours >= 1,
    hours_10:   totalHours >= 10,
    hours_25:   totalHours >= 25,
    hours_50:   totalHours >= 50,
    hours_100:  totalHours >= 100,
    hours_200:  totalHours >= 200,

    consistency_1m: hasConsistencyWindow(sortedAllWeeks, weekSet, 4),
    consistency_2m: hasConsistencyWindow(sortedAllWeeks, weekSet, 8),
    consistency_3m: hasConsistencyWindow(sortedAllWeeks, weekSet, 12),
    consistency_6m: hasConsistencyWindow(sortedAllWeeks, weekSet, 24),

    streak_2w:  personalBestWeeks >= 2,
    streak_4w:  personalBestWeeks >= 4,
    streak_8w:  personalBestWeeks >= 8,
    streak_12w: personalBestWeeks >= 12,

    first_event:        completedCount >= 1,
    new_role:           rolesHeld.size >= 2,
    jack_of_all_trades: ['distribution', 'wellness', 'skill_enhancement'].every(c => categoriesAttended.has(c)),

    distribution_regular: categoryCount.distribution >= 5,
    wellness_regular:     categoryCount.wellness     >= 5,
    skill_regular:        categoryCount.skill_enhancement >= 5,
    distribution_pro:     categoryCount.distribution >= 15,
    wellness_pro:         categoryCount.wellness     >= 15,
    skill_pro:            categoryCount.skill_enhancement >= 15,

    member_6m: monthsSinceJoined >= 6  && completedCount >= 1,
    member_1y: monthsSinceJoined >= 12 && completedCount >= 1,
    member_2y: monthsSinceJoined >= 24 && completedCount >= 1,

    welcome_back: hasComeback,
  };

  // ── Persist newly earned badges ──────────────────────────────────────────
  const newlyEarned = [];
  for (const [key, isEligible] of Object.entries(eligible)) {
    if (isEligible && !earnedMap.has(key)) {
      newlyEarned.push(key);
    }
  }

  if (newlyEarned.length > 0) {
    await sql`
      INSERT INTO volunteer_badges (volunteer_id, badge_key)
      SELECT ${volunteer_id}, unnest(${newlyEarned}::text[])
      ON CONFLICT DO NOTHING
    `;
    // Refresh earned map with the new timestamps
    const freshEarned = await sql`
      SELECT badge_key, earned_at FROM volunteer_badges WHERE volunteer_id = ${volunteer_id}
    `;
    for (const r of freshEarned) earnedMap.set(r.badge_key, r.earned_at);
  }

  // ── Progress hints ────────────────────────────────────────────────────────
  const hourThresholds = [1, 10, 25, 50, 100, 200];
  const nextThreshold = hourThresholds.find(t => totalHours < t) ?? null;

  const depthProgress = {
    distribution: { current: categoryCount.distribution, regular: 5, pro: 15 },
    wellness:     { current: categoryCount.wellness,     regular: 5, pro: 15 },
    skill_enhancement: { current: categoryCount.skill_enhancement, regular: 5, pro: 15 },
  };

  // ── Build response ────────────────────────────────────────────────────────
  const badges = definitions.map(def => {
    const earned = earnedMap.has(def.badge_key);
    const entry = {
      badge_key:  def.badge_key,
      group_name: def.group_name,
      label:      def.label,
      description: def.description,
      icon:       def.icon,
      sort_order: def.sort_order,
      earned,
      earned_at:  earned ? earnedMap.get(def.badge_key) : null,
    };

    // Attach progress for relevant badges
    if (!earned) {
      if (def.badge_key.startsWith('hours_')) {
        const target = parseInt(def.badge_key.split('_')[1]);
        if (totalHours < target) entry.progress = { current: Math.floor(totalHours), target };
      } else if (def.badge_key === 'distribution_regular') {
        entry.progress = { current: categoryCount.distribution, target: 5 };
      } else if (def.badge_key === 'wellness_regular') {
        entry.progress = { current: categoryCount.wellness, target: 5 };
      } else if (def.badge_key === 'skill_regular') {
        entry.progress = { current: categoryCount.skill_enhancement, target: 5 };
      } else if (def.badge_key === 'distribution_pro') {
        entry.progress = { current: categoryCount.distribution, target: 15 };
      } else if (def.badge_key === 'wellness_pro') {
        entry.progress = { current: categoryCount.wellness, target: 15 };
      } else if (def.badge_key === 'skill_pro') {
        entry.progress = { current: categoryCount.skill_enhancement, target: 15 };
      }
    }

    return entry;
  });

  const attendanceRate = completedShifts.length > 0
    ? Math.round(((completedShifts.length - noShowCount) / completedShifts.length) * 100)
    : null;

  return {
    badges,
    streak: {
      current_weeks:       currentStreakWeeks,
      personal_best_weeks: personalBestWeeks,
    },
    attendance_rate: attendanceRate,
    next_hour_milestone: nextThreshold
      ? { target: nextThreshold, current: Math.floor(totalHours) }
      : null,
    depth_progress: depthProgress,
  };
}
