import { describe, it, expect } from 'vitest'
import { PROACTIVE_COOLDOWN_SECONDS, canTriggerProactivePause, buildChatPayload } from './logic.js'

describe('canTriggerProactivePause', () => {
  it('returns true when there is no prior proactive message', () => {
    expect(canTriggerProactivePause(null)).toBe(true)
  })

  it('returns false when under the cooldown', () => {
    expect(canTriggerProactivePause(10)).toBe(false)
  })

  it('returns true when at or past the cooldown', () => {
    expect(canTriggerProactivePause(PROACTIVE_COOLDOWN_SECONDS)).toBe(true)
    expect(canTriggerProactivePause(PROACTIVE_COOLDOWN_SECONDS + 5)).toBe(true)
  })
})

describe('buildChatPayload', () => {
  const transcript = [{ start: 0, duration: 1, text: 'hi' }]
  const history = [{ role: 'user', content: 'earlier' }]

  it('builds a question payload including the message', () => {
    const payload = buildChatPayload({
      transcript,
      history,
      trigger: 'question',
      message: 'what is this?',
      language: 'en',
    })
    expect(payload).toEqual({
      transcript,
      history,
      trigger: 'question',
      message: 'what is this?',
      language: 'en',
    })
  })

  it('throws when trigger is question but message is missing', () => {
    expect(() =>
      buildChatPayload({ transcript, history, trigger: 'question', language: 'en' })
    ).toThrow()
  })

  it('builds a proactive_pause payload including the window', () => {
    const payload = buildChatPayload({
      transcript,
      history,
      trigger: 'proactive_pause',
      windowStart: 0,
      windowEnd: 30,
      language: 'en',
    })
    expect(payload).toEqual({
      transcript,
      history,
      trigger: 'proactive_pause',
      windowStart: 0,
      windowEnd: 30,
      language: 'en',
    })
  })

  it('throws when trigger is proactive_pause but window is missing', () => {
    expect(() =>
      buildChatPayload({ transcript, history, trigger: 'proactive_pause', language: 'en' })
    ).toThrow()
  })

  it('builds a proactive_end payload with no message or window', () => {
    const payload = buildChatPayload({
      transcript,
      history,
      trigger: 'proactive_end',
      language: 'en',
    })
    expect(payload).toEqual({
      transcript,
      history,
      trigger: 'proactive_end',
      language: 'en',
    })
  })
})
