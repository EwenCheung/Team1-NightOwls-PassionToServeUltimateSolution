<template>
  <Header />
  <section class="mx-auto max-w-[1100px] px-4 md:px-6 mt-4 pb-16">
    <div v-if="loading" class="py-12">
      <LoadingScreen />
    </div>

    <div v-else-if="loadError" class="mt-12 text-center text-gray-500">
      {{ loadError }}
      <br />
      <RouterLink to="/courses" class="text-purple-600 hover:underline">{{ t('courseDetail.backToCourses') }}</RouterLink>
    </div>

    <template v-else>
      <RouterLink to="/courses" class="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mt-6">
        ← {{ t('courseDetail.backTo', { track: trackName(course.track) }) }}
      </RouterLink>

      <h1 class="text-2xl font-bold text-gray-900 mt-3">{{ course.title }}</h1>
      <p class="text-sm text-gray-500 mt-1 mb-5">{{ course.description }}</p>

      <div class="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-6 items-start">
      <div>
      <!-- Video -->
      <div class="aspect-video w-full rounded-xl overflow-hidden bg-black">
        <div ref="playerEl" class="w-full h-full"></div>
      </div>

      <!-- Mark complete -->
      <div class="mt-4 flex items-center justify-between">
        <span v-if="course.status === 'completed'" class="text-sm text-green-700 font-medium inline-flex items-center gap-1.5">
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
          {{ t('courseDetail.completed') }}
        </span>
        <span v-else class="text-sm text-gray-400">{{ t('courseDetail.notCompleted') }}</span>

        <button
          v-if="course.status !== 'completed'"
          @click="markComplete"
          :disabled="completing"
          class="rounded-lg bg-purple-600 text-white text-sm font-medium px-4 py-2 hover:bg-purple-700 disabled:opacity-50"
        >
          {{ completing ? t('courseDetail.saving') : t('courseDetail.markComplete') }}
        </button>
      </div>
      <p v-if="completeError" class="text-sm text-red-600 mt-2">{{ completeError }}</p>

      <!-- AI Notes panel -->
      <div class="mt-8 rounded-xl border bg-white p-5">
        <div class="flex items-center justify-between mb-3 gap-3">
          <h2 class="font-semibold text-gray-900">{{ t('courseDetail.notes') }}</h2>
          <div class="flex items-center gap-2">
            <span v-if="notesState === 'ready'" class="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
              {{ t('courseDetail.aiGenerated') }}
            </span>
            <select
              v-model="selectedLang"
              @change="onLangChange"
              class="text-xs border border-gray-300 rounded-md px-2 py-1 text-gray-600"
            >
              <option v-for="(name, code) in SUPPORTED_LANGUAGES" :key="code" :value="code">{{ name }}</option>
            </select>
          </div>
        </div>

        <div v-if="notesState === 'checking'" class="text-sm text-gray-400">{{ t('courseDetail.checkingNotes') }}</div>

        <div v-else-if="notesState === 'idle'" class="text-sm text-gray-500">
          <p class="mb-3">{{ t('courseDetail.notesIntro') }}</p>
          <button
            @click="generateNotes"
            class="rounded-lg border border-purple-300 text-purple-700 text-sm font-medium px-4 py-2 hover:bg-purple-50"
          >
            {{ t('courseDetail.generateNotes') }}
          </button>
        </div>

        <div v-else-if="notesState === 'generating'" class="flex items-center gap-2 text-sm text-gray-500">
          <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 11-6.219-8.56" />
          </svg>
          {{ t('courseDetail.generatingNotes') }}
        </div>

        <div v-else-if="notesState === 'failed'" class="text-sm">
          <p class="text-red-600 mb-3">{{ notesError || t('courseDetail.notesFailed') }}</p>
          <button
            @click="generateNotes"
            class="rounded-lg border border-red-300 text-red-700 text-sm font-medium px-4 py-2 hover:bg-red-50"
          >
            {{ t('courseDetail.retry') }}
          </button>
        </div>

        <div v-else-if="notesState === 'ready'" class="text-sm text-gray-700 space-y-5">
          <p class="text-gray-800">{{ notesContent.overview }}</p>

          <div v-for="(section, i) in notesContent.sections" :key="i">
            <h3 class="font-semibold text-gray-900 text-sm mb-1">{{ section.heading }}</h3>
            <p>{{ section.content }}</p>
          </div>

          <div v-if="notesContent.keyTerms?.length" class="rounded-lg bg-gray-50 border border-gray-200 p-3">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">{{ t('courseDetail.keyTerms') }}</p>
            <dl class="space-y-1.5">
              <div v-for="(kt, i) in notesContent.keyTerms" :key="i">
                <dt class="inline font-medium text-gray-900">{{ kt.term }}:</dt>
                <dd class="inline text-gray-600"> {{ kt.definition }}</dd>
              </div>
            </dl>
          </div>

          <p class="text-gray-800">{{ notesContent.summary }}</p>

          <div v-if="notesContent.practiceTip" class="rounded-lg bg-purple-50 border border-purple-200 p-3">
            <p class="text-xs font-medium text-purple-600 uppercase tracking-wide mb-1">{{ t('courseDetail.tryIt') }}</p>
            <p class="text-purple-900">{{ notesContent.practiceTip }}</p>
          </div>

          <button
            @click="downloadNotes"
            class="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 mt-2"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
            </svg>
            {{ t('courseDetail.downloadNotes') }}
          </button>
        </div>
      </div>

      <!-- Quiz panel -->
      <div class="mt-6 rounded-xl border bg-white p-5">
        <h2 class="font-semibold text-gray-900 mb-3">{{ t('courseDetail.quickCheck') }}</h2>

        <div v-if="course.status !== 'completed'" class="text-sm text-gray-400">
          {{ t('courseDetail.quizLockedHint') }}
        </div>

        <div v-else-if="quizState === 'idle'" class="text-sm text-gray-500">
          <p class="mb-3">{{ t('courseDetail.quizIntro') }}</p>
          <button
            @click="generateQuiz"
            class="rounded-lg border border-purple-300 text-purple-700 text-sm font-medium px-4 py-2 hover:bg-purple-50"
          >
            {{ t('courseDetail.startQuiz') }}
          </button>
        </div>

        <div v-else-if="quizState === 'generating'" class="flex items-center gap-2 text-sm text-gray-500">
          <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 11-6.219-8.56" />
          </svg>
          {{ t('courseDetail.generatingQuiz') }}
        </div>

        <div v-else-if="quizState === 'failed'" class="text-sm">
          <p class="text-red-600 mb-3">{{ quizError || t('courseDetail.quizFailed') }}</p>
          <button
            @click="generateQuiz"
            class="rounded-lg border border-red-300 text-red-700 text-sm font-medium px-4 py-2 hover:bg-red-50"
          >
            {{ t('courseDetail.retry') }}
          </button>
        </div>

        <div v-else-if="quizState === 'ready'" class="space-y-5">
          <div v-for="(q, qi) in quizQuestions" :key="qi">
            <p class="text-sm font-medium text-gray-900 mb-2">{{ qi + 1 }}. {{ q.question }}</p>
            <div class="space-y-1.5">
              <button
                v-for="(opt, oi) in q.options"
                :key="oi"
                @click="selectAnswer(qi, oi)"
                class="w-full text-left text-sm rounded-lg border px-3 py-2 transition-colors"
                :class="optionClass(q, qi, oi)"
              >
                {{ opt }}
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>

      <AiTeacherChat :chat="aiTeacher" />
      </div>
    </template>
  </section>
</template>

<script setup>
import { ref, watch, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import AiTeacherChat from '@/components/Course/AiTeacherChat.vue'
import { apiClient } from '@/utils/api'
import { trackName } from '@/data/trackMeta'
import { SUPPORTED_LANGUAGES } from '@/data/languages'
import { useAiTeacherChat } from '@/composables/useAiTeacherChat'

const route = useRoute()
const { t, locale } = useI18n()

const loading = ref(true)
const loadError = ref('')
const course = ref(null)

const completing = ref(false)
const completeError = ref('')

const emptyNotes = () => ({ overview: '', sections: [], keyTerms: [], summary: '', practiceTip: '' })

const selectedLang = ref('en')
const notesState = ref('checking') // checking | idle | generating | ready | failed
const notesContent = ref(emptyNotes())
const notesError = ref('')

const quizState = ref('idle') // idle | generating | ready | failed
const quizQuestions = ref([])
const quizAnswers = ref([]) // selected option index per question, or null
const quizError = ref('')

// Follows the same app-wide `locale` the notes panel already syncs to —
// one language control on the page, not two.
const aiTeacher = useAiTeacherChat(locale)

// ── Data loading — watches the route param so navigating between two
// course detail pages (e.g. via the My Notes or Home widget links)
// reloads everything instead of showing stale data from the previous
// course (Vue Router reuses the component instance for the same route). ──
watch(
  () => route.params.id,
  async (courseId) => {
    if (!courseId) return
    loading.value = true
    loadError.value = ''
    course.value = null
    completeError.value = ''
    // Default the notes language to whatever language the app is set to,
    // so a beneficiary reading the UI in Tamil gets Tamil notes by default.
    selectedLang.value = SUPPORTED_LANGUAGES[locale.value] ? locale.value : 'en'
    notesState.value = 'checking'
    notesContent.value = emptyNotes()
    quizState.value = 'idle'
    quizQuestions.value = []
    quizAnswers.value = []
    aiTeacher.reset()

    try {
      course.value = await apiClient.get(`/beneficiary/courses/${courseId}`)
    } catch (e) {
      loadError.value = t('courseDetail.courseNotFound')
      loading.value = false
      return
    }
    loading.value = false

    await fetchNotes(selectedLang.value)
    if (course.value.status === 'completed') await fetchQuiz()
    aiTeacher.loadTranscript(courseId)

    await nextTick()
    setupPlayer(course.value.youtube_video_id, courseId)
  },
  { immediate: true }
)

// ── Notes ───────────────────────────────────────────────────────────────
async function fetchNotes(lang) {
  notesState.value = 'checking'
  try {
    const notes = await apiClient.get(`/beneficiary/courses/${route.params.id}/notes?lang=${lang}`)
    if (notes.status === 'ready') {
      notesContent.value = notes.content || emptyNotes()
      notesState.value = 'ready'
    } else {
      notesState.value = 'idle'
    }
  } catch (e) {
    notesState.value = 'idle'
  }
}

function onLangChange() {
  fetchNotes(selectedLang.value)
}

// If the user switches the whole app's language from the header, follow it
// here too rather than leaving notes stranded in the previous language.
watch(locale, (newLocale) => {
  if (!SUPPORTED_LANGUAGES[newLocale]) return
  if (selectedLang.value === newLocale) return
  selectedLang.value = newLocale
  fetchNotes(newLocale)
})

async function generateNotes() {
  notesState.value = 'generating'
  notesError.value = ''
  try {
    const notes = await apiClient.post(`/beneficiary/courses/${route.params.id}/notes/generate`, {
      lang: selectedLang.value,
    })
    if (notes.status === 'ready') {
      notesContent.value = notes.content || emptyNotes()
      notesState.value = 'ready'
    } else {
      notesState.value = 'failed'
    }
  } catch (e) {
    notesError.value = e?.message || "Couldn't generate notes. Please try again."
    notesState.value = 'failed'
  }
}

function downloadNotes() {
  const n = notesContent.value
  const lines = [course.value.title, '', n.overview, '']

  for (const section of n.sections || []) {
    lines.push(section.heading, section.content, '')
  }

  if (n.keyTerms?.length) {
    lines.push('Key terms:')
    for (const kt of n.keyTerms) lines.push(`- ${kt.term}: ${kt.definition}`)
    lines.push('')
  }

  lines.push('Summary:', n.summary, '')

  if (n.practiceTip) lines.push('Try it:', n.practiceTip)

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${course.value.title.slice(0, 60).replace(/[^\w\- ]/g, '')}-notes.txt`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// ── Mark complete ──────────────────────────────────────────────────────
async function markComplete() {
  completing.value = true
  completeError.value = ''
  try {
    await apiClient.post(`/beneficiary/courses/${route.params.id}/complete`)
    course.value = { ...course.value, status: 'completed' }
  } catch (e) {
    completeError.value = t('courseDetail.failedComplete')
  } finally {
    completing.value = false
  }
}

// ── Quiz ────────────────────────────────────────────────────────────────
async function fetchQuiz() {
  try {
    const quiz = await apiClient.get(`/beneficiary/courses/${route.params.id}/quiz`)
    if (quiz.status === 'ready') {
      quizQuestions.value = quiz.content || []
      quizAnswers.value = quizQuestions.value.map(() => null)
      quizState.value = 'ready'
    } else {
      quizState.value = 'idle'
    }
  } catch {
    quizState.value = 'idle'
  }
}

async function generateQuiz() {
  quizState.value = 'generating'
  quizError.value = ''
  try {
    const quiz = await apiClient.post(`/beneficiary/courses/${route.params.id}/quiz/generate`)
    if (quiz.status === 'ready') {
      quizQuestions.value = quiz.content || []
      quizAnswers.value = quizQuestions.value.map(() => null)
      quizState.value = 'ready'
    } else {
      quizState.value = 'failed'
    }
  } catch (e) {
    quizError.value = e?.message || "Couldn't generate a quiz. Please try again."
    quizState.value = 'failed'
  }
}

function selectAnswer(questionIndex, optionIndex) {
  if (quizAnswers.value[questionIndex] !== null && quizAnswers.value[questionIndex] !== undefined) return
  quizAnswers.value[questionIndex] = optionIndex
}

function optionClass(question, qi, oi) {
  const selected = quizAnswers.value[qi]
  if (selected === null || selected === undefined) {
    return 'border-gray-200 hover:border-purple-300 hover:bg-purple-50'
  }
  if (oi === question.correctIndex) return 'border-green-400 bg-green-50 text-green-800'
  if (oi === selected) return 'border-red-400 bg-red-50 text-red-800'
  return 'border-gray-200 opacity-60'
}

// ── YouTube player + resume-where-you-left-off ────────────────────────
const playerEl = ref(null)
let player = null
let saveInterval = null
let ytApiPromise = null

function positionKey(courseId) {
  return `course_video_position_${courseId}`
}
function savePosition(courseId, seconds) {
  if (!courseId || !Number.isFinite(seconds) || seconds < 0) return
  try {
    localStorage.setItem(positionKey(courseId), String(Math.floor(seconds)))
  } catch {
    // ignore (e.g. private browsing)
  }
}
function loadPosition(courseId) {
  try {
    const v = localStorage.getItem(positionKey(courseId))
    return v ? Number(v) : 0
  } catch {
    return 0
  }
}

function loadYouTubeIframeAPI() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise
  ytApiPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previous === 'function') previous()
      resolve(window.YT)
    }
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(tag)
    }
  })
  return ytApiPromise
}

function teardownPlayer(courseIdForSave) {
  if (saveInterval) {
    clearInterval(saveInterval)
    saveInterval = null
  }
  if (player) {
    try {
      const t = player.getCurrentTime?.()
      if (typeof t === 'number') savePosition(courseIdForSave, t)
    } catch {
      // player may already be torn down
    }
    try {
      player.destroy()
    } catch {
      // ignore
    }
    player = null
  }
}

async function setupPlayer(videoId, courseId) {
  teardownPlayer(courseId)
  if (!playerEl.value) return
  const YT = await loadYouTubeIframeAPI()
  if (!playerEl.value) return // navigated away while the API script was loading

  const startAt = loadPosition(courseId)
  player = new YT.Player(playerEl.value, {
    videoId,
    playerVars: { start: startAt, playsinline: 1 },
    events: {
      onReady: () => {
        saveInterval = setInterval(() => {
          try {
            const t = player.getCurrentTime()
            savePosition(courseId, t)
          } catch {
            // ignore
          }
        }, 5000)
      },
      onStateChange: (e) => {
        if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
          try {
            savePosition(courseId, player.getCurrentTime())
          } catch {
            // ignore
          }
        }
        if (e.data === YT.PlayerState.PAUSED) {
          aiTeacher.onPlayerPaused(player.getCurrentTime())
        }
        if (e.data === YT.PlayerState.ENDED) {
          aiTeacher.onPlayerEnded()
        }
      },
    },
  })
}

onBeforeUnmount(() => {
  teardownPlayer(route.params.id)
})
</script>
