import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { aiTeacherClient } from './client.js'

let originalFetch

beforeEach(() => {
  originalFetch = globalThis.fetch
})

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('aiTeacherClient', () => {
  it('getTranscript issues a GET against the course transcript endpoint', async () => {
    globalThis.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/courses/42/transcript')
      expect(init.method).toBe('GET')
      return { status: 200, json: async () => ({ transcript: [] }) }
    })
    const result = await aiTeacherClient.getTranscript(42)
    expect(result).toEqual({ status: 200, data: { transcript: [] } })
  })

  it('getTranscript passes through a 422 (no captions) response', async () => {
    globalThis.fetch = vi.fn(async () => ({ status: 422, json: async () => ({ error: 'no captions' }) }))
    const result = await aiTeacherClient.getTranscript(42)
    expect(result).toEqual({ status: 422, data: { error: 'no captions' } })
  })

  it('postChat posts the payload as JSON', async () => {
    const payload = { trigger: 'question', message: 'hi', transcript: [], history: [], language: 'en' }
    globalThis.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/ai-teacher/chat')
      expect(init.method).toBe('POST')
      expect(JSON.parse(init.body)).toEqual(payload)
      return { status: 200, json: async () => ({ reply: 'hello' }) }
    })
    const result = await aiTeacherClient.postChat(payload)
    expect(result).toEqual({ status: 200, data: { reply: 'hello' } })
  })
})
