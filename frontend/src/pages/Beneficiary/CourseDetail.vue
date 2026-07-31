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
      <RouterLink to="/courses" class="inline-flex items-center gap-1 min-h-[48px] text-base text-gray-500 hover:text-gray-700 mt-4">
        ← {{ t('courseDetail.backTo', { track: trackName(course.track) }) }}
      </RouterLink>

      <h1 class="text-3xl font-bold text-gray-900 mt-1">{{ course.title }}</h1>
      <p class="text-base text-gray-600 mt-1.5 mb-5">{{ course.description }}</p>

      <div>
      <!-- Video -->
      <div class="aspect-video w-full rounded-xl overflow-hidden bg-black">
        <div ref="playerEl" class="w-full h-full"></div>
      </div>

      <!-- Mark complete -->
      <div class="mt-4 flex items-center justify-between">
        <span v-if="course.status === 'completed'" class="text-base text-green-700 font-medium inline-flex items-center gap-1.5">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
          {{ t('courseDetail.completed') }}
        </span>
        <span v-else class="text-base text-gray-400">{{ t('courseDetail.notCompleted') }}</span>

        <button
          v-if="course.status !== 'completed'"
          @click="markComplete"
          :disabled="completing"
          class="min-h-[48px] rounded-lg bg-purple-600 text-white text-base font-medium px-5 hover:bg-purple-700 disabled:opacity-50"
        >
          {{ completing ? t('courseDetail.saving') : t('courseDetail.markComplete') }}
        </button>
      </div>
      <p v-if="completeError" class="text-base text-red-600 mt-2">{{ completeError }}</p>

      <!-- Panel tabs. Stacking Notes + Cards + My Notes + Quiz vertically
           made this page roughly six screens tall on a phone, burying the
           quiz below a full set of teaching notes. -->
      <div class="mt-8 flex gap-1 border-b border-gray-200 overflow-x-auto" role="tablist">
        <button
          v-for="tab in panelTabs"
          :key="tab.key"
          @click="activePanel = tab.key"
          role="tab"
          :aria-selected="activePanel === tab.key"
          class="inline-flex items-center gap-1.5 min-h-[48px] px-4 text-base font-medium border-b-2 -mb-px whitespace-nowrap transition-colors"
          :class="activePanel === tab.key
            ? 'border-purple-600 text-purple-700'
            : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'"
        >
          {{ tab.label }}
          <span v-if="tab.badge" class="text-xs px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700">{{ tab.badge }}</span>
          <span v-if="tab.dot" class="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
        </button>
      </div>

      <!-- AI Notes panel -->
      <div v-show="activePanel === 'notes'" class="mt-4 rounded-xl border bg-white p-5">
        <div class="flex items-center justify-between mb-3 gap-3">
          <h2 class="text-lg font-semibold text-gray-900">{{ t('courseDetail.notes') }}</h2>
          <div class="flex items-center gap-2">
            <span v-if="notesState === 'ready'" class="text-sm font-medium px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">
              {{ t('courseDetail.aiGenerated') }}
            </span>
            <!-- Custom language picker: a native <select> renders as an OS
                 dropdown that ignores our styling and looks out of place. -->
            <div class="relative" ref="langMenuEl">
              <button
                type="button"
                @click="langMenuOpen = !langMenuOpen"
                class="inline-flex items-center gap-2 min-h-[44px] pl-3 pr-2.5 rounded-full border border-gray-200 bg-white text-base text-gray-700 hover:border-purple-300 hover:bg-purple-50 transition-colors"
                :aria-expanded="langMenuOpen"
                aria-haspopup="listbox"
              >
                <svg class="w-4 h-4 text-gray-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
                </svg>
                <span class="font-medium">{{ SUPPORTED_LANGUAGES[selectedLang] }}</span>
                <svg class="w-4 h-4 text-gray-400 shrink-0 transition-transform" :class="langMenuOpen && 'rotate-180'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <div
                v-if="langMenuOpen"
                class="absolute right-0 mt-2 w-52 rounded-xl border border-gray-200 bg-white shadow-lg overflow-hidden z-20 py-1"
                role="listbox"
              >
                <button
                  v-for="(name, code) in SUPPORTED_LANGUAGES"
                  :key="code"
                  type="button"
                  role="option"
                  :aria-selected="selectedLang === code"
                  @click="pickLang(code)"
                  class="w-full flex items-center justify-between gap-2 min-h-[44px] px-3.5 text-left text-base transition-colors"
                  :class="selectedLang === code
                    ? 'bg-purple-50 text-purple-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'"
                >
                  <span>{{ name }}</span>
                  <svg v-if="selectedLang === code" class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M20 6L9 17l-5-5" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-if="notesState === 'checking'" class="text-base text-gray-400">{{ t('courseDetail.checkingNotes') }}</div>

        <div v-else-if="notesState === 'idle'" class="text-base text-gray-600">
          <p class="mb-3">{{ t('courseDetail.notesIntro') }}</p>
          <button
            @click="generateNotes"
            class="min-h-[48px] rounded-lg border border-purple-300 text-purple-700 text-base font-medium px-5 hover:bg-purple-50"
          >
            {{ t('courseDetail.generateNotes') }}
          </button>
        </div>

        <div v-else-if="notesState === 'generating'" class="flex items-center gap-2 text-base text-gray-500">
          <svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 11-6.219-8.56" />
          </svg>
          {{ t('courseDetail.generatingNotes') }}
        </div>

        <div v-else-if="notesState === 'failed'" class="text-base">
          <p class="text-red-600 mb-3">{{ notesError || t('courseDetail.notesFailed') }}</p>
          <button
            @click="generateNotes"
            class="min-h-[48px] rounded-lg border border-red-300 text-red-700 text-base font-medium px-5 hover:bg-red-50"
          >
            {{ t('courseDetail.retry') }}
          </button>
        </div>

        <div v-else-if="notesState === 'ready'" class="text-base text-gray-700 space-y-5 leading-relaxed">
          <p class="text-gray-800">{{ notesContent.overview }}</p>

          <div v-for="(section, i) in notesContent.sections" :key="i">
            <h3 class="font-semibold text-gray-900 text-lg mb-2">{{ section.heading }}</h3>
            <ul class="space-y-2">
              <li
                v-for="(point, pi) in sectionPoints(section)"
                :key="pi"
                class="flex items-start gap-2"
              >
                <span class="mt-2.5 w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0"></span>
                <span class="flex-1 py-1">{{ point }}</span>
                <!-- Always rendered, never hover-gated: this is a phone-first
                     audience and touch devices have no hover state. The
                     button box is 40px for tapping, but the icon is small
                     and low-contrast so it stays out of the way while
                     reading. -->
                <button
                  @click="addToMyNotes(point)"
                  class="shrink-0 -mr-1 w-10 h-10 grid place-items-center rounded-lg transition-colors"
                  :class="isSaved(point)
                    ? 'text-green-600'
                    : 'text-gray-300 hover:text-purple-600 hover:bg-purple-50 active:bg-purple-100'"
                  :title="t('courseDetail.saveToMyNotes')"
                  :aria-label="t('courseDetail.saveToMyNotes')"
                >
                  <svg v-if="isSaved(point)" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 2h12a2 2 0 012 2v18l-8-4-8 4V4a2 2 0 012-2z" />
                  </svg>
                  <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 2h12a2 2 0 012 2v18l-8-4-8 4V4a2 2 0 012-2z" />
                  </svg>
                </button>
              </li>
            </ul>
          </div>

          <div v-if="notesContent.keyTerms?.length" class="rounded-lg bg-gray-50 border border-gray-200 p-4">
            <p class="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">{{ t('courseDetail.keyTerms') }}</p>
            <dl class="space-y-2">
              <div v-for="(kt, i) in notesContent.keyTerms" :key="i" class="flex items-start gap-2">
                <span class="flex-1 py-1">
                  <dt class="inline font-semibold text-gray-900">{{ kt.term }}:</dt>
                  <dd class="inline text-gray-600"> {{ kt.definition }}</dd>
                </span>
                <button
                  @click="addToMyNotes(`${kt.term}: ${kt.definition}`)"
                  class="shrink-0 -mr-1 w-10 h-10 grid place-items-center rounded-lg transition-colors"
                  :class="isSaved(`${kt.term}: ${kt.definition}`)
                    ? 'text-green-600'
                    : 'text-gray-300 hover:text-purple-600 hover:bg-purple-50 active:bg-purple-100'"
                  :title="t('courseDetail.saveToMyNotes')"
                  :aria-label="t('courseDetail.saveToMyNotes')"
                >
                  <svg v-if="isSaved(`${kt.term}: ${kt.definition}`)" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 2h12a2 2 0 012 2v18l-8-4-8 4V4a2 2 0 012-2z" />
                  </svg>
                  <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 2h12a2 2 0 012 2v18l-8-4-8 4V4a2 2 0 012-2z" />
                  </svg>
                </button>
              </div>
            </dl>
          </div>

          <p class="text-gray-800">{{ notesContent.summary }}</p>

          <div v-if="notesContent.practiceTip" class="rounded-lg bg-purple-50 border border-purple-200 p-4">
            <p class="text-sm font-medium text-purple-600 uppercase tracking-wide mb-1">{{ t('courseDetail.tryIt') }}</p>
            <p class="text-purple-900">{{ notesContent.practiceTip }}</p>
          </div>

          <button
            @click="downloadNotes"
            class="inline-flex items-center gap-2 min-h-[48px] text-base text-gray-600 hover:text-gray-900"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" />
            </svg>
            {{ t('courseDetail.downloadNotes') }}
          </button>
        </div>
      </div>

      <!-- Flashcards — built from the key terms the AI notes already
           produce, so this costs no extra AI calls. -->
      <div v-if="activePanel === 'cards' && flashcards.length" class="mt-4 rounded-xl border bg-white p-5">
        <h2 class="text-lg font-semibold text-gray-900 mb-1">{{ t('courseDetail.flashcards') }}</h2>
        <p class="text-base text-gray-500 mb-4">{{ t('courseDetail.flashcardsIntro') }}</p>

        <button
          @click="cardFlipped = !cardFlipped"
          class="w-full rounded-xl border-2 border-purple-200 bg-purple-50 hover:bg-purple-100 transition-colors p-6 min-h-[160px] flex flex-col items-center justify-center text-center"
        >
          <span v-if="!cardFlipped" class="text-xl font-semibold text-gray-900">
            {{ flashcards[cardIndex].term }}
          </span>
          <span v-else class="text-base text-gray-800 leading-relaxed">
            {{ flashcards[cardIndex].definition }}
          </span>
          <span class="text-sm text-purple-500 mt-3">{{ t('courseDetail.flashcardTapHint') }}</span>
        </button>

        <div class="flex items-center justify-between mt-4">
          <button
            @click="prevCard"
            :disabled="cardIndex === 0"
            class="min-h-[48px] px-4 rounded-lg border border-gray-300 text-base text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            {{ t('courseDetail.previous') }}
          </button>
          <span class="text-sm text-gray-500">
            {{ t('courseDetail.cardOf', { current: cardIndex + 1, total: flashcards.length }) }}
          </span>
          <button
            @click="nextCard"
            :disabled="cardIndex === flashcards.length - 1"
            class="min-h-[48px] px-4 rounded-lg border border-gray-300 text-base text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            {{ t('courseDetail.next') }}
          </button>
        </div>
      </div>

      <!-- My own notes -->
      <div v-show="activePanel === 'mynotes'" class="mt-4 rounded-xl border bg-white p-5">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-lg font-semibold text-gray-900">{{ t('courseDetail.myNote') }}</h2>
          <span v-if="noteSaveState === 'saving'" class="text-sm text-gray-400">{{ t('courseDetail.saving') }}</span>
          <span v-else-if="noteSaveState === 'saved'" class="text-sm text-green-600">{{ t('courseDetail.saved') }}</span>
          <button
            v-else-if="noteSaveState === 'failed'"
            @click="saveMyNote"
            class="text-sm text-red-600 hover:underline"
          >{{ t('courseDetail.saveFailed') }}</button>
        </div>

        <p v-if="noteSaveError" class="text-sm text-red-600 mb-2">{{ noteSaveError }}</p>

        <textarea
          ref="myNoteEl"
          v-model="myNote"
          @input="queueNoteSave"
          rows="6"
          :placeholder="t('courseDetail.myNotePlaceholder')"
          class="w-full rounded-lg border border-gray-300 p-3 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-500"
        ></textarea>
      </div>

      <!-- Quiz panel -->
      <div v-show="activePanel === 'quiz'" class="mt-4 rounded-xl border bg-white p-5">
        <h2 class="text-lg font-semibold text-gray-900 mb-3">{{ t('courseDetail.quickCheck') }}</h2>

        <div v-if="course.status !== 'completed'" class="text-base text-gray-400">
          {{ t('courseDetail.quizLockedHint') }}
        </div>

        <div v-else-if="quizState === 'idle'" class="text-base text-gray-600">
          <p class="mb-3">{{ t('courseDetail.quizIntro') }}</p>
          <button
            @click="generateQuiz"
            class="min-h-[48px] rounded-lg border border-purple-300 text-purple-700 text-base font-medium px-5 hover:bg-purple-50"
          >
            {{ t('courseDetail.startQuiz') }}
          </button>
        </div>

        <div v-else-if="quizState === 'generating'" class="flex items-center gap-2 text-base text-gray-500">
          <svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 11-6.219-8.56" />
          </svg>
          {{ t('courseDetail.generatingQuiz') }}
        </div>

        <div v-else-if="quizState === 'failed'" class="text-base">
          <p class="text-red-600 mb-3">{{ quizError || t('courseDetail.quizFailed') }}</p>
          <button
            @click="generateQuiz"
            class="min-h-[48px] rounded-lg border border-red-300 text-red-700 text-base font-medium px-5 hover:bg-red-50"
          >
            {{ t('courseDetail.retry') }}
          </button>
        </div>

        <div v-else-if="quizState === 'ready'" class="space-y-6">
          <div v-for="(q, qi) in quizQuestions" :key="qi">
            <p class="text-base font-medium text-gray-900 mb-2">{{ qi + 1 }}. {{ q.question }}</p>
            <div class="space-y-2">
              <button
                v-for="(opt, oi) in q.options"
                :key="oi"
                @click="selectAnswer(qi, oi)"
                class="w-full text-left text-base rounded-lg border px-4 py-3 min-h-[48px] transition-colors"
                :class="optionClass(q, qi, oi)"
              >
                {{ opt }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- AI Teacher panel — one of the course tabs, so it sits in the same
           place as Notes/Cards/Quiz rather than claiming its own column. -->
      <div v-show="activePanel === 'teacher'" class="mt-4">
        <AiTeacherChat :chat="aiTeacher" />
      </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue'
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

// ── Personal notes ─────────────────────────────────────────────────────
const myNote = ref('')
const myNoteEl = ref(null)
const noteSaveState = ref('') // '' | saving | saved | failed
const noteSaveError = ref('')
let noteSaveTimer = null

// A line counts as saved if it's already present in the personal notes, so
// the bookmark stays filled across reloads rather than only flashing after
// a tap. Derived from myNote (which is loaded from the DB), not from
// transient click state.
const savedLines = computed(() => {
  const set = new Set()
  for (const raw of (myNote.value || '').split('\n')) {
    const line = raw.trim()
    if (line.startsWith('•')) set.add(line.slice(1).trim())
  }
  return set
})

function isSaved(text) {
  return savedLines.value.has(text)
}

// ── Panel tabs ─────────────────────────────────────────────────────────
// NOTE: panelTabs reads `flashcards`, which is declared further down, so
// the computed and its watcher must live *after* that declaration —
// watch() reads its source immediately and would otherwise hit the
// temporal dead zone. See below the flashcard section.
const activePanel = ref('notes') // notes | cards | mynotes | quiz

// ── Flashcards, derived from the AI key terms (no extra AI calls) ──────
const cardIndex = ref(0)
const cardFlipped = ref(false)
const flashcards = computed(() => notesContent.value.keyTerms || [])

function nextCard() {
  if (cardIndex.value < flashcards.value.length - 1) {
    cardIndex.value++
    cardFlipped.value = false
  }
}
function prevCard() {
  if (cardIndex.value > 0) {
    cardIndex.value--
    cardFlipped.value = false
  }
}

// The AI teacher sets chat.expanded itself when it has something unprompted
// to say (e.g. on video pause). Rather than yanking the learner off whatever
// they're reading, that surfaces as a dot on the tab. Declared before
// panelTabs, which reads it.
const teacherUnread = ref(false)

// Declared here (not with `activePanel` above) because it depends on
// `flashcards`, and watch() evaluates its source during setup.
const panelTabs = computed(() => {
  const tabs = [{ key: 'notes', label: t('courseDetail.tabNotes') }]
  // Cards only exist once notes have been generated (they're built from
  // the key terms), so don't offer an empty tab.
  if (flashcards.value.length) {
    tabs.push({ key: 'cards', label: t('courseDetail.tabCards'), badge: flashcards.value.length })
  }
  tabs.push({ key: 'mynotes', label: t('courseDetail.tabMyNotes') })
  tabs.push({ key: 'quiz', label: t('courseDetail.tabQuiz') })
  tabs.push({ key: 'teacher', label: t('aiTeacher.title'), dot: teacherUnread.value })
  return tabs
})

watch(activePanel, (panel) => {
  if (panel === 'teacher') teacherUnread.value = false
})

// If the active tab disappears (e.g. notes cleared, so Cards goes away),
// fall back to Notes rather than showing a blank panel.
watch(panelTabs, (tabs) => {
  if (!tabs.some((tb) => tb.key === activePanel.value)) activePanel.value = 'notes'
})

// Sections may arrive as { points: [...] } (current shape) or as a prose
// `content` string (older cached notes). Normalise so both render.
function sectionPoints(section) {
  if (Array.isArray(section?.points) && section.points.length) return section.points
  if (typeof section?.content === 'string' && section.content.trim()) {
    return section.content.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean)
  }
  return []
}

// Tap-to-save: appends a line from the AI notes into the learner's own
// notes. Typing freely on a phone in a second language is a real barrier,
// so this gives them a way to build notes with one tap.
// Toggles a line in/out of the personal notes. Tapping a filled bookmark
// removes that line again, so the control is reversible rather than a
// one-way action the learner has to undo by hand in the text box.
function addToMyNotes(text) {
  const line = `• ${text}`
  const lines = (myNote.value || '').split('\n')

  if (isSaved(text)) {
    myNote.value = lines.filter((l) => l.trim() !== line).join('\n').trim()
  } else {
    myNote.value = myNote.value.trim() ? `${myNote.value.trim()}\n${line}` : line
  }
  queueNoteSave()
}

function queueNoteSave() {
  noteSaveState.value = 'saving'
  clearTimeout(noteSaveTimer)
  noteSaveTimer = setTimeout(saveMyNote, 800)
}

async function saveMyNote() {
  noteSaveState.value = 'saving'
  noteSaveError.value = ''
  try {
    await apiClient.put(`/beneficiary/courses/${route.params.id}/my-note`, {
      content: myNote.value,
    })
    noteSaveState.value = 'saved'
    setTimeout(() => {
      if (noteSaveState.value === 'saved') noteSaveState.value = ''
    }, 2000)
  } catch (e) {
    // Never fail silently here — losing someone's writing without telling
    // them is worse than showing an error. Surfaces the real message and
    // offers a retry; the text stays in the box either way.
    console.error('Failed to save personal note:', e)
    noteSaveState.value = 'failed'
    noteSaveError.value = e?.message || 'Could not save your notes.'
  }
}

// ── AI Teacher (Ewen's) ────────────────────────────────────────────────
// Follows the same app-wide `locale` the notes panel already syncs to —
// one language control on the page, not two.
const aiTeacher = useAiTeacherChat(locale)

// Must come after `aiTeacher` exists: watch() runs its getter immediately
// to capture the initial value, so referencing it earlier hits the
// temporal dead zone and kills the whole component.
watch(() => aiTeacher.expanded, (isExpanded) => {
  if (isExpanded && activePanel.value !== 'teacher') teacherUnread.value = true
})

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
    myNote.value = ''
    noteSaveState.value = ''
    cardIndex.value = 0
    cardFlipped.value = false
    activePanel.value = 'notes'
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
    await fetchMyNote()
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

async function fetchMyNote() {
  try {
    const res = await apiClient.get(`/beneficiary/courses/${route.params.id}/my-note`)
    myNote.value = res.content || ''
  } catch (e) {
    // Personal notes are additive — if this fails the rest of the page
    // should still work, so just start with an empty box.
    console.warn('Failed to load personal note:', e)
    myNote.value = ''
  }
}

// ── Language picker ────────────────────────────────────────────────────
const langMenuOpen = ref(false)
const langMenuEl = ref(null)

function pickLang(code) {
  langMenuOpen.value = false
  if (code === selectedLang.value) return
  selectedLang.value = code
  fetchNotes(code)
}

// Listener is attached only while the menu is open, so there's no
// document-level handler running for the life of the page.
function onDocClickForLang(e) {
  if (langMenuEl.value && !langMenuEl.value.contains(e.target)) langMenuOpen.value = false
}
function onEscForLang(e) {
  if (e.key === 'Escape') langMenuOpen.value = false
}
watch(langMenuOpen, (open) => {
  if (open) {
    document.addEventListener('click', onDocClickForLang, true)
    document.addEventListener('keydown', onEscForLang)
  } else {
    document.removeEventListener('click', onDocClickForLang, true)
    document.removeEventListener('keydown', onEscForLang)
  }
})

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
    lines.push(section.heading)
    for (const point of sectionPoints(section)) lines.push(`- ${point}`)
    lines.push('')
  }

  if (n.keyTerms?.length) {
    lines.push('Key terms:')
    for (const kt of n.keyTerms) lines.push(`- ${kt.term}: ${kt.definition}`)
    lines.push('')
  }

  lines.push('Summary:', n.summary, '')

  if (n.practiceTip) lines.push('Try it:', n.practiceTip, '')

  if (myNote.value.trim()) {
    lines.push('', '--- My Notes ---', myNote.value.trim())
  }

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
  // Belt and braces: the watcher removes these when the menu closes, but
  // navigating away with the menu still open would otherwise leak them.
  document.removeEventListener('click', onDocClickForLang, true)
  document.removeEventListener('keydown', onEscForLang)

  teardownPlayer(route.params.id)
  // Flush any pending note save so navigating away doesn't lose the last
  // few keystrokes sitting in the debounce window.
  if (noteSaveTimer) {
    clearTimeout(noteSaveTimer)
    saveMyNote()
  }
})
</script>
