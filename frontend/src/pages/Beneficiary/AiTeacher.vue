<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { aiTeacherClient } from './aiTeacher/client.js'
import { canTriggerProactivePause, buildChatPayload } from './aiTeacher/logic.js'

const route = useRoute()
const courseId = route.params.courseId

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'ta', label: 'தமிழ்' },
]

const status = ref('loading') // loading | no_captions | not_found | ready | fatal_error
const course = ref(null)
const transcript = ref([])
const messages = ref([]) // { role: 'user' | 'assistant', content, proactive: boolean }
const language = ref('en')
const chatInput = ref('')
const chatPending = ref(false)
const chatError = ref(false)

let player = null
let lastCoveredTime = 0
let lastProactiveAt = null // seconds of video playback at last proactive message

function history() {
  return messages.value.map((m) => ({ role: m.role, content: m.content }))
}

async function sendChat(trigger, extra = {}) {
  chatPending.value = true
  chatError.value = false
  try {
    const payload = buildChatPayload({
      transcript: transcript.value,
      history: history(),
      trigger,
      language: language.value,
      ...extra,
    })
    const { status: httpStatus, data } = await aiTeacherClient.postChat(payload)
    if (httpStatus !== 200) {
      chatError.value = true
      return
    }
    messages.value.push({ role: 'assistant', content: data.reply, proactive: trigger !== 'question' })
  } finally {
    chatPending.value = false
  }
}

async function askQuestion() {
  const message = chatInput.value.trim()
  if (!message) return
  messages.value.push({ role: 'user', content: message, proactive: false })
  chatInput.value = ''
  await sendChat('question', { message })
}

function onPlayerStateChange(event) {
  if (!window.YT) return
  const currentTime = player.getCurrentTime()

  if (event.data === window.YT.PlayerState.PAUSED) {
    const secondsSinceLastProactive = lastProactiveAt === null ? null : currentTime - lastProactiveAt
    if (canTriggerProactivePause(secondsSinceLastProactive) && currentTime > lastCoveredTime) {
      const windowStart = lastCoveredTime
      const windowEnd = currentTime
      lastCoveredTime = currentTime
      lastProactiveAt = currentTime
      sendChat('proactive_pause', { windowStart, windowEnd })
    }
  }

  if (event.data === window.YT.PlayerState.ENDED) {
    sendChat('proactive_end', {})
  }
}

function loadYouTubeIframeApi() {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve()
      return
    }
    const previousReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.()
      resolve()
    }
    if (document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) return
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(tag)
  })
}

async function initPlayer(videoId) {
  await loadYouTubeIframeApi()
  player = new window.YT.Player('ai-teacher-player', {
    videoId,
    events: {
      onStateChange: onPlayerStateChange,
    },
  })
}

onMounted(async () => {
  const coursesResult = await aiTeacherClient.getCourses()
  const found = coursesResult.data?.courses?.find((c) => c.id === courseId)
  if (!found) {
    status.value = 'not_found'
    return
  }
  course.value = found

  const { status: httpStatus, data } = await aiTeacherClient.getTranscript(found.youtubeVideoId)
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
  await initPlayer(found.youtubeVideoId)
})

onBeforeUnmount(() => {
  if (player?.destroy) player.destroy()
})
</script>

<template>
  <Header />
  <div class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <div v-if="status === 'loading'">
      <LoadingScreen />
    </div>
    <p v-else-if="status === 'not_found'">
      Course not found.
      <RouterLink :to="{ name: 'aiteacher' }" class="text-purple-600 underline">Back to courses</RouterLink>
    </p>
    <p v-else-if="status === 'no_captions'" class="text-gray-600">
      This video doesn't have captions, so the AI teacher can't teach from it yet.
    </p>
    <p v-else-if="status === 'fatal_error'" class="text-red-600">
      Something went wrong loading this course. Please try again later.
    </p>

    <div v-else class="grid md:grid-cols-[2fr_1fr] gap-6">
      <div>
        <h1 class="text-2xl font-bold mb-4">{{ course.title }}</h1>
        <div id="ai-teacher-player"></div>

        <label class="block mt-4 text-sm font-medium">
          Language
          <select v-model="language" class="block mt-1 border rounded px-2 py-1">
            <option v-for="lang in LANGUAGES" :key="lang.code" :value="lang.code">{{ lang.label }}</option>
          </select>
        </label>
      </div>

      <div class="chat-panel border rounded-lg p-4 flex flex-col">
        <ul class="chat-messages flex-1 space-y-3 overflow-y-auto">
          <li v-for="(m, i) in messages" :key="i" :class="m.role === 'assistant' ? 'text-left' : 'text-right'">
            <span v-if="m.role === 'assistant'" class="inline-block text-xs font-semibold text-purple-600 mb-1">
              AI Teacher{{ m.proactive ? ' (proactive)' : '' }}
            </span>
            <p class="text-sm">{{ m.content }}</p>
          </li>
        </ul>
        <p v-if="chatError" class="text-red-600 text-sm mt-2">
          Something went wrong.
          <button type="button" class="underline" @click="sendChat('question', { message: chatInput })">Retry</button>
        </p>
        <form class="mt-3 flex gap-2" @submit.prevent="askQuestion">
          <input
            v-model="chatInput"
            :disabled="chatPending"
            placeholder="Ask the AI teacher a question…"
            class="flex-1 border rounded px-2 py-1 text-sm"
          />
          <button
            type="submit"
            :disabled="chatPending"
            class="px-3 py-1 rounded bg-purple-600 text-white text-sm disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
