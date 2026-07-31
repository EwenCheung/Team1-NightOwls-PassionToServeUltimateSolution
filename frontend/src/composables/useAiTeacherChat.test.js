import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { aiTeacherClient } from './aiTeacherChat/client.js'
import { useAiTeacherChat } from './useAiTeacherChat.js'

vi.mock('./aiTeacherChat/client.js', () => ({
  aiTeacherClient: {
    getTranscript: vi.fn(),
    postChat: vi.fn(),
  },
}))

describe('useAiTeacherChat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sends the current question once, outside the prior history', async () => {
    aiTeacherClient.postChat.mockResolvedValue({ status: 200, data: { reply: 'Answer' } })
    const chat = useAiTeacherChat(ref('en'))
    chat.chatInput = 'What is this?'

    await chat.askQuestion()

    expect(aiTeacherClient.postChat).toHaveBeenCalledWith(expect.objectContaining({
      message: 'What is this?',
      history: [],
    }))
    expect(chat.messages).toHaveLength(2)
  })

  it('retries the exact failed question without duplicating its user message', async () => {
    aiTeacherClient.postChat
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValueOnce({ status: 200, data: { reply: 'Recovered' } })
    const chat = useAiTeacherChat(ref('en'))
    chat.chatInput = 'Please explain'

    await chat.askQuestion()
    expect(chat.chatError).toBe(true)
    await chat.retryLastRequest()

    expect(aiTeacherClient.postChat).toHaveBeenCalledTimes(2)
    expect(aiTeacherClient.postChat.mock.calls[1][0]).toEqual(aiTeacherClient.postChat.mock.calls[0][0])
    expect(chat.messages.filter((message) => message.role === 'user')).toHaveLength(1)
    expect(chat.messages.at(-1).content).toBe('Recovered')
  })

  it('retries a proactive failure with its original trigger and window', async () => {
    aiTeacherClient.postChat
      .mockResolvedValueOnce({ status: 503, data: { error: 'unavailable' } })
      .mockResolvedValueOnce({ status: 200, data: { reply: 'Summary' } })
    const chat = useAiTeacherChat(ref('en'))
    chat.status = 'ready'

    await chat.onPlayerPaused(45)
    await chat.retryLastRequest()

    expect(aiTeacherClient.postChat.mock.calls[1][0]).toEqual(expect.objectContaining({
      trigger: 'proactive_pause',
      windowStart: 0,
      windowEnd: 45,
    }))
  })

  it('does not start a proactive request while another chat request is pending', async () => {
    let finishRequest
    aiTeacherClient.postChat.mockImplementation(() => new Promise((resolve) => {
      finishRequest = resolve
    }))
    const chat = useAiTeacherChat(ref('en'))
    chat.status = 'ready'
    chat.chatInput = 'Question'

    const question = chat.askQuestion()
    chat.onPlayerEnded()
    expect(aiTeacherClient.postChat).toHaveBeenCalledTimes(1)

    finishRequest({ status: 200, data: { reply: 'Answer' } })
    await question
  })
})
