import { ref, reactive } from 'vue'
import { aiTeacherClient } from './aiTeacherChat/client.js'
import { canTriggerProactivePause, buildChatPayload } from './aiTeacherChat/logic.js'

// Conversational AI teacher for a course's video: proactive explanations on
// pause/end (30s cooldown, see logic.js) plus on-demand Q&A, grounded in the
// video's transcript. One instance per CourseDetail.vue page; call reset()
// + loadTranscript(courseId) whenever the page's course id changes (that
// page reuses one component instance across course navigations).
//
// `language` is a Ref (pass the app's useI18n().locale) — read fresh on
// every send so a language switch mid-conversation takes effect on the
// next message, matching how the AI notes panel already follows locale.
export function useAiTeacherChat(language) {
  const status = ref('idle') // idle | loading | no_captions | ready | fatal_error
  const transcript = ref([])
  const messages = ref([]) // { role: 'user' | 'assistant', content, proactive }
  const expanded = ref(false)
  const chatPending = ref(false)
  const chatError = ref(false)
  const chatInput = ref('')
  const lastFailedRequest = ref(null)

  let lastCoveredTime = 0
  let lastProactiveAt = null // seconds of video playback at last proactive message
  // Remembered from loadTranscript so every subsequent chat can tell the
  // backend which course this is, without the caller having to pass it twice.
  let currentCourseId = null

  function reset() {
    status.value = 'idle'
    transcript.value = []
    messages.value = []
    expanded.value = false
    chatPending.value = false
    chatError.value = false
    chatInput.value = ''
    lastFailedRequest.value = null
    lastCoveredTime = 0
    lastProactiveAt = null
    currentCourseId = null
  }

  async function loadTranscript(courseId) {
    status.value = 'loading'
    currentCourseId = courseId
    try {
      const { status: httpStatus, data } = await aiTeacherClient.getTranscript(courseId)
      if (httpStatus === 422) {
        status.value = 'no_captions'
        return
      }
      if (httpStatus !== 200) {
        status.value = 'fatal_error'
        return
      }
      transcript.value = data.transcript
      status.value = 'ready'
    } catch {
      status.value = 'fatal_error'
    }
  }

  function history() {
    return messages.value.map((m) => ({ role: m.role, content: m.content }))
  }

  async function sendChat(trigger, extra = {}, requestHistory = history()) {
    if (chatPending.value) return false

    chatPending.value = true
    chatError.value = false
    const request = { trigger, extra, history: requestHistory }
    try {
      const payload = buildChatPayload({
        transcript: transcript.value,
        history: requestHistory,
        trigger,
        language: language.value,
        courseId: currentCourseId,
        ...extra,
      })
      const { status: httpStatus, data } = await aiTeacherClient.postChat(payload)
      if (httpStatus !== 200) {
        chatError.value = true
        lastFailedRequest.value = request
        return false
      }
      messages.value.push({ role: 'assistant', content: data.reply, proactive: trigger !== 'question' })
      lastFailedRequest.value = null
      // A proactive message is easy to miss if the panel is collapsed —
      // surface it instead of leaving it silently unread.
      if (trigger !== 'question') expanded.value = true
      return true
    } catch {
      chatError.value = true
      lastFailedRequest.value = request
      return false
    } finally {
      chatPending.value = false
    }
  }

  async function askQuestion() {
    const message = chatInput.value.trim()
    if (!message || chatPending.value) return
    const requestHistory = history()
    messages.value.push({ role: 'user', content: message, proactive: false })
    chatInput.value = ''
    await sendChat('question', { message }, requestHistory)
  }

  async function retryLastRequest() {
    if (!lastFailedRequest.value || chatPending.value) return false
    const { trigger, extra, history: requestHistory } = lastFailedRequest.value
    return sendChat(trigger, extra, requestHistory)
  }

  function onPlayerPaused(currentTime) {
    if (status.value !== 'ready' || chatPending.value) return
    const secondsSinceLastProactive = lastProactiveAt === null ? null : currentTime - lastProactiveAt
    if (canTriggerProactivePause(secondsSinceLastProactive) && currentTime > lastCoveredTime) {
      const windowStart = lastCoveredTime
      const windowEnd = currentTime
      lastCoveredTime = currentTime
      lastProactiveAt = currentTime
      return sendChat('proactive_pause', { windowStart, windowEnd })
    }
  }

  function onPlayerEnded() {
    if (status.value !== 'ready' || chatPending.value) return
    return sendChat('proactive_end', {})
  }

  // Wrapped in reactive() (not returned as a plain object of refs) so nested
  // refs auto-unwrap in templates when this whole object is passed down as
  // a single prop, e.g. <AiTeacherChat :chat="aiTeacher" />.
  return reactive({
    status,
    messages,
    expanded,
    chatPending,
    chatError,
    chatInput,
    reset,
    loadTranscript,
    askQuestion,
    sendChat,
    retryLastRequest,
    onPlayerPaused,
    onPlayerEnded,
  })
}
