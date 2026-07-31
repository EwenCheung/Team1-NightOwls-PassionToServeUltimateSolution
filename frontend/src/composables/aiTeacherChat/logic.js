export const PROACTIVE_COOLDOWN_SECONDS = 30

export function canTriggerProactivePause(secondsSinceLastProactive) {
  return secondsSinceLastProactive === null || secondsSinceLastProactive >= PROACTIVE_COOLDOWN_SECONDS
}

export function buildChatPayload({ transcript, history, trigger, message, windowStart, windowEnd, language }) {
  const base = { transcript, history, trigger, language }

  if (trigger === 'question') {
    if (!message) throw new Error('message is required for trigger "question"')
    return { ...base, message }
  }

  if (trigger === 'proactive_pause') {
    if (windowStart == null || windowEnd == null) {
      throw new Error('windowStart and windowEnd are required for trigger "proactive_pause"')
    }
    return { ...base, windowStart, windowEnd }
  }

  if (trigger === 'proactive_end') {
    return base
  }

  throw new Error(`unknown trigger: ${trigger}`)
}
