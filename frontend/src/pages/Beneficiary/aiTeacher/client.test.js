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
  it('getCourses issues a GET and returns status + parsed body', async () => {
    globalThis.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/ai-teacher/courses')
      expect(init.method).toBe('GET')
      return { status: 200, json: async () => ({ courses: [] }) }
    })
    const result = await aiTeacherClient.getCourses()
    expect(result).toEqual({ status: 200, data: { courses: [] } })
  })

  it('getTranscript posts the video id as JSON', async () => {
    globalThis.fetch = vi.fn(async (url, init) => {
      expect(url).toContain('/beneficiary/ai-teacher/transcript')
      expect(init.method).toBe('POST')
      expect(JSON.parse(init.body)).toEqual({ youtubeVideoId: 'abc' })
      return { status: 422, json: async () => ({ error: 'no_captions' }) }
    })
    const result = await aiTeacherClient.getTranscript('abc')
    expect(result).toEqual({ status: 422, data: { error: 'no_captions' } })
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
