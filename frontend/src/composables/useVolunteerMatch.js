// Shared between TaskCard.vue (compact summary) and TaskDetailModal.vue (full
// picker) so the ranking/scoring/tooltip logic behind the "In charge" field
// only lives in one place.

// The backend score reflects fit for the event overall; nudge it using the
// task's own role tag (or title, if no role is set) so different tasks in the
// same event don't all rank the same volunteer first.
function taskRelevanceBonus(task, skills) {
  const label = (task.role || task.title || '').toLowerCase()
  return (skills || []).some((skill) => {
    const words = skill.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
    return words.some((w) => label.includes(w))
  }) ? 15 : 0
}

// Volunteers who put their own name down for this task sort above everyone
// else regardless of score. A high match on someone who hasn't volunteered for
// it is a guess; a willing person is a fact, and the operator picking from
// this list needs to see the facts first. Score still orders within each group.
export function rankVolunteersForTask(volunteers, task) {
  const interested = new Set((task?.interested ?? []).map((i) => i.volunteer_id))
  return [...(volunteers || [])]
    .map((v) => {
      const bonus = taskRelevanceBonus(task, v.skills)
      return {
        ...v,
        match_score: v.match_score == null ? null : Math.min(100, v.match_score + bonus),
        title_bonus_applied: bonus > 0,
        interested: interested.has(v.volunteer_id),
      }
    })
    .sort((a, b) =>
      (Number(b.interested) - Number(a.interested)) ||
      ((b.match_score ?? -1) - (a.match_score ?? -1))
    )
}

export function scorePillClass(v) {
  if (!v?.match_breakdown?.hasRequirements) return 'bg-canvas-deep text-ink-soft border-line/15'
  const score = v.match_score
  if (score >= 70) return 'bg-lime text-ink border-line'
  if (score >= 40) return 'bg-sun text-ink border-line'
  return 'bg-canvas-deep text-ink-soft border-line/20'
}

export function scoreLabel(v) {
  if (!v || v.match_score == null) return '—'
  return v.match_breakdown?.hasRequirements ? `${v.match_score}%` : 'no reqs set'
}

export function matchTooltip(v) {
  const b = v?.match_breakdown
  if (!b) return ''
  if (!b.hasRequirements) {
    return 'No skills/languages set on this event, so there\'s nothing to match against — this volunteer isn\'t scored on fit. Add "Skills/Languages Needed" on the event form to enable real matching.'
  }
  const parts = []
  if (b.matchedSkills.length || b.missingSkills.length) {
    const has = b.matchedSkills.length ? `has ${b.matchedSkills.join(', ')}` : 'has none of the skills needed'
    parts.push(b.missingSkills.length ? `Skills: ${has}; missing ${b.missingSkills.join(', ')}` : `Skills: ${has}`)
  }
  if (b.matchedLanguages.length || b.missingLanguages.length) {
    const has = b.matchedLanguages.length ? `speaks ${b.matchedLanguages.join(', ')}` : 'speaks none of the languages needed'
    parts.push(b.missingLanguages.length ? `Languages: ${has}; missing ${b.missingLanguages.join(', ')}` : `Languages: ${has}`)
  }
  parts.push(!b.availabilityKnown ? 'Availability not set in their profile' : b.availabilityMatch ? 'Free at this event\'s time slot' : 'Not marked available at this time slot')
  if (v.title_bonus_applied) parts.push('Their skills also relate to this task')
  return parts.join('. ') + '.'
}
