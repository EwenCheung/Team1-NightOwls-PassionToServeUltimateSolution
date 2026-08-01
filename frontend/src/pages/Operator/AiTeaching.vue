<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <StateBlock variant="error" title="We couldn't load AI settings" :description="authError" />
  </div>

  <div v-else class="flex justify-center px-4 py-6 md:px-12">
    <div class="w-full max-w-7xl">
      <PageHero
        eyebrow="Operator"
        title="How the AI"
        highlight="teaches"
        lede="The AI teacher sits alongside each course video and answers learners' questions. Tell it what learners on each course may not know yet, and it stops explaining every subject the same way."
        accent="brand"
      />
      <PageTabs :tabs="AI_TABS" class="mb-6" />

      <div v-if="loading" class="py-16"><LoadingScreen /></div>

      <StateBlock v-else-if="loadError" variant="error" title="Couldn't load courses" :description="loadError" />

      <StateBlock
        v-else-if="courses.length === 0"
        variant="empty"
        title="No courses yet"
        description="Once courses exist, you'll be able to set how the AI teacher should teach each one."
      />

      <div v-else class="space-y-8">
        <section v-for="group in grouped" :key="group.track">
          <h2 class="ps-display text-xl mb-1">{{ trackLabel(group.track) }}</h2>
          <p class="text-xs text-ink-soft mb-3">
            Courses in this track usually share a teaching approach — they were set up the same way,
            and you can change any of them on its own.
          </p>

          <div class="space-y-3">
            <details
              v-for="course in group.courses"
              :key="course.course_id"
              class="ps-card overflow-hidden"
            >
              <summary class="flex cursor-pointer flex-wrap items-center gap-3 p-4">
                <span class="ps-eyebrow !text-ink-soft">{{ course.order_in_track }}</span>
                <span class="flex-1 min-w-0 text-sm font-bold text-ink">{{ course.title }}</span>
                <span
                  v-if="course.teaching_notes"
                  class="rounded-full border-2 border-line bg-lime px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink"
                >Coached</span>
                <span
                  v-else
                  class="rounded-full border-2 border-line/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft"
                >Default</span>
              </summary>

              <div class="border-t-2 border-line/10 p-4 space-y-4">
                <div>
                  <label :for="`persona-${course.course_id}`" class="ps-eyebrow !text-ink">Who the teacher is</label>
                  <p class="text-xs text-ink-soft mt-1 mb-2">
                    Leave empty to use the default friendly, patient teacher.
                  </p>
                  <textarea
                    :id="`persona-${course.course_id}`"
                    v-model="drafts[course.course_id].teaching_persona"
                    rows="2"
                    :maxlength="MAX_PERSONA"
                    class="w-full rounded-2xl border-2 border-line bg-canvas p-3 text-sm text-ink focus:outline-none focus:border-brand"
                  ></textarea>
                </div>

                <div>
                  <label :for="`notes-${course.course_id}`" class="ps-eyebrow !text-ink">How to teach this course</label>
                  <p class="text-xs text-ink-soft mt-1 mb-2">
                    What learners may not know yet, which words to explain first, what to compare things to.
                    This is the part that makes a real difference.
                  </p>
                  <textarea
                    :id="`notes-${course.course_id}`"
                    v-model="drafts[course.course_id].teaching_notes"
                    rows="5"
                    :maxlength="MAX_NOTES"
                    class="w-full rounded-2xl border-2 border-line bg-canvas p-3 text-sm text-ink focus:outline-none focus:border-brand"
                  ></textarea>
                  <p class="mt-1.5 text-right text-[11px] text-ink-soft">
                    {{ (drafts[course.course_id].teaching_notes || '').length }} / {{ MAX_NOTES }}
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    class="ps-btn ps-btn-primary !min-h-9 !text-xs"
                    :disabled="!isDirty(course) || savingId === course.course_id"
                    @click="save(course)"
                  >{{ savingId === course.course_id ? 'Saving…' : 'Save' }}</button>
                  <button
                    type="button"
                    class="ps-btn ps-btn-ghost !min-h-9 !text-xs"
                    :disabled="!isDirty(course) || savingId === course.course_id"
                    @click="discard(course)"
                  >Discard</button>
                  <span v-if="isDirty(course)" class="ps-eyebrow text-coral-deep">Unsaved</span>
                  <span v-if="errors[course.course_id]" class="text-xs font-semibold text-coral-deep">
                    {{ errors[course.course_id] }}
                  </span>
                </div>
              </div>
            </details>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import PageTabs from '@/components/PageTabs.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { apiClient } from '@/utils/api'
import { useAuth } from '@/composables/useAuth'
import { useToast } from '@/composables/useToast'
import { AI_TABS } from '@/constants/aiTabs'

const { loading: loadingUser, error: authError } = useAuth()
const { showSuccess } = useToast()

// Mirrors backend/models/operator/courses.model.js.
const MAX_PERSONA = 500
const MAX_NOTES = 2000

const TRACK_LABELS = {
  computer_literacy: 'Computer literacy',
  language_literacy: 'Language literacy',
  financial_literacy: 'Financial literacy',
  digital_safety: 'Digital safety',
  cooking_basics: 'Cooking basics',
}

const loading = ref(true)
const loadError = ref('')
const savingId = ref(null)
const courses = ref([])
const drafts = reactive({})
const errors = reactive({})

// Grouped in the UI rather than by the API, because the API already returns
// them ordered by track then position — regrouping here keeps the endpoint a
// plain list that anything else can reuse.
const grouped = computed(() => {
  const out = []
  for (const c of courses.value) {
    let group = out.find((g) => g.track === c.track)
    if (!group) out.push((group = { track: c.track, courses: [] }))
    group.courses.push(c)
  }
  return out
})

function trackLabel(track) {
  return TRACK_LABELS[track] ?? track.replace(/_/g, ' ')
}

function seedDraft(course) {
  drafts[course.course_id] = {
    teaching_persona: course.teaching_persona ?? '',
    teaching_notes: course.teaching_notes ?? '',
  }
}

function isDirty(course) {
  const d = drafts[course.course_id]
  if (!d) return false
  return (
    d.teaching_persona !== (course.teaching_persona ?? '') ||
    d.teaching_notes !== (course.teaching_notes ?? '')
  )
}

onMounted(async () => {
  try {
    courses.value = await apiClient.get('/operator/courses')
    courses.value.forEach(seedDraft)
  } catch (e) {
    loadError.value = e.message || 'Failed to load courses.'
  } finally {
    loading.value = false
  }
})

async function save(course) {
  if (savingId.value) return
  savingId.value = course.course_id
  errors[course.course_id] = ''
  try {
    const updated = await apiClient.put(`/operator/courses/${course.course_id}/teaching`, {
      ...drafts[course.course_id],
    })
    // Replace the source row so the dirty check compares against what was
    // actually stored — the server trims and nulls empty strings, so echoing
    // the draft back would leave the row permanently "dirty".
    Object.assign(course, updated)
    seedDraft(course)
    showSuccess(`Saved — the AI teacher will use this for "${course.title}"`)
  } catch (e) {
    errors[course.course_id] = e.message || 'Could not save.'
  } finally {
    savingId.value = null
  }
}

function discard(course) {
  seedDraft(course)
  errors[course.course_id] = ''
}
</script>
