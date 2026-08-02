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
        eyebrow="Organiser"
        title="How the AI"
        highlight="teaches"
        lede="The AI teacher sits beside each course video and answers learners' questions. Set this once per subject and every lesson uses it — including ones you add later."
        accent="brand"
      />
      <PageTabs :tabs="AI_TABS" class="mb-6" />

      <div v-if="loading" class="py-16"><LoadingScreen /></div>

      <StateBlock v-else-if="loadError" variant="error" title="Couldn't load subjects" :description="loadError" />

      <StateBlock
        v-else-if="tracks.length === 0"
        variant="empty"
        title="No subjects yet"
        description="Once courses exist, you'll be able to set how the AI teacher should teach each subject."
      />

      <div v-else class="space-y-5">
        <section v-for="track in tracks" :key="track.track" class="ps-card p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="ps-display text-xl">{{ track.label }}</h2>
              <p class="text-xs text-ink-soft mt-1">
                {{ track.courses.length }}
                {{ track.courses.length === 1 ? 'lesson' : 'lessons' }} — all taught this way unless
                you change one of them below.
              </p>
            </div>
            <span
              v-if="overrideCount(track)"
              class="rounded-full border-2 border-line bg-sun/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink"
            >{{ overrideCount(track) }} custom</span>
          </div>

          <div class="mt-4 space-y-4">
            <div>
              <label :for="`persona-${track.track}`" class="ps-eyebrow !text-ink">Who the teacher is</label>
              <p class="text-xs text-ink-soft mt-1 mb-2">Leave empty for a friendly, patient default.</p>
              <textarea
                :id="`persona-${track.track}`"
                v-model="drafts[track.track].teaching_persona"
                rows="2"
                :maxlength="MAX_PERSONA"
                class="w-full rounded-2xl border-2 border-line bg-canvas p-3 text-sm text-ink focus:outline-none focus:border-brand"
              ></textarea>
            </div>

            <div>
              <label :for="`notes-${track.track}`" class="ps-eyebrow !text-ink">How to teach this subject</label>
              <p class="text-xs text-ink-soft mt-1 mb-2">
                What learners may not know yet, which words to explain first, what to compare things to.
                This is the part that makes a real difference.
              </p>
              <textarea
                :id="`notes-${track.track}`"
                v-model="drafts[track.track].teaching_notes"
                rows="5"
                :maxlength="MAX_NOTES"
                class="w-full rounded-2xl border-2 border-line bg-canvas p-3 text-sm text-ink focus:outline-none focus:border-brand"
              ></textarea>
              <p class="mt-1.5 text-right text-[11px] text-ink-soft">
                {{ (drafts[track.track].teaching_notes || '').length }} / {{ MAX_NOTES }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <button
                type="button"
                class="ps-btn ps-btn-primary !min-h-9 !text-xs"
                :disabled="!isTrackDirty(track) || savingKey === track.track"
                @click="saveTrack(track)"
              >{{ savingKey === track.track ? 'Saving…' : 'Save' }}</button>
              <button
                type="button"
                class="ps-btn ps-btn-ghost !min-h-9 !text-xs"
                :disabled="!isTrackDirty(track) || savingKey === track.track"
                @click="discardTrack(track)"
              >Discard</button>
              <span v-if="isTrackDirty(track)" class="ps-eyebrow text-coral-deep">Unsaved</span>
              <span v-if="errors[track.track]" class="text-xs font-semibold text-coral-deep">{{ errors[track.track] }}</span>
              <span v-else-if="track.updated_at" class="text-xs text-ink-soft">
                Last changed by {{ track.updated_by_name || 'someone on your team' }} on {{ formatDate(track.updated_at) }}
              </span>
            </div>
          </div>

          <!-- Per-lesson overrides are the exception, so they stay folded away.
               Putting them at the same level as the subject default would
               suggest you're meant to fill them in, which is the habit this
               screen exists to avoid. -->
          <details class="mt-5 border-t-2 border-line/10 pt-4">
            <summary class="ps-eyebrow !text-ink cursor-pointer">
              Teach one lesson differently ({{ track.courses.length }})
            </summary>
            <p class="mt-2 text-xs text-ink-soft">
              Only needed when a single lesson breaks the pattern. Clear the box to go back to the
              subject default above.
            </p>

            <div class="mt-3 space-y-3">
              <div
                v-for="course in track.courses"
                :key="course.course_id"
                class="rounded-2xl border-2 border-line/15 bg-canvas-deep/40 p-3"
              >
                <div class="flex flex-wrap items-center gap-2">
                  <span class="ps-eyebrow !text-ink-soft">{{ course.order_in_track }}</span>
                  <span class="flex-1 min-w-0 text-sm font-bold text-ink">{{ course.title }}</span>
                  <span
                    :class="course.teaching_notes || course.teaching_persona
                      ? 'border-line bg-sun/40 text-ink'
                      : 'border-line/20 text-ink-soft'"
                    class="rounded-full border-2 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]"
                  >{{ course.teaching_notes || course.teaching_persona ? 'Custom' : 'Subject default' }}</span>
                </div>

                <textarea
                  v-model="courseDrafts[course.course_id].teaching_notes"
                  rows="3"
                  :maxlength="MAX_NOTES"
                  placeholder="Leave empty to use the subject default above."
                  class="mt-2 w-full rounded-xl border-2 border-line bg-canvas p-2.5 text-xs text-ink placeholder:text-ink-soft/60 focus:outline-none focus:border-brand"
                ></textarea>

                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    class="ps-btn ps-btn-primary !min-h-8 !px-3 !text-[11px]"
                    :disabled="!isCourseDirty(course) || savingKey === course.course_id"
                    @click="saveCourse(track, course)"
                  >{{ savingKey === course.course_id ? 'Saving…' : 'Save' }}</button>
                  <span v-if="isCourseDirty(course)" class="ps-eyebrow text-coral-deep">Unsaved</span>
                  <span v-if="errors[course.course_id]" class="text-xs font-semibold text-coral-deep">
                    {{ errors[course.course_id] }}
                  </span>
                </div>
              </div>
            </div>
          </details>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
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

const loading = ref(true)
const loadError = ref('')
const savingKey = ref(null)
const tracks = ref([])
const drafts = reactive({})
const courseDrafts = reactive({})
const errors = reactive({})

function seedTrackDraft(track) {
  drafts[track.track] = {
    teaching_persona: track.teaching_persona ?? '',
    teaching_notes: track.teaching_notes ?? '',
  }
}

function seedCourseDraft(course) {
  // Only the course's OWN override seeds the box — never the inherited value.
  // Showing the inherited text would make an empty override look filled in, and
  // the first save would silently turn every lesson into a copy of its subject,
  // which is exactly the inheritance this screen was rebuilt to preserve.
  courseDrafts[course.course_id] = { teaching_notes: course.teaching_notes ?? '' }
}

function isTrackDirty(track) {
  const d = drafts[track.track]
  return !!d && (
    d.teaching_persona !== (track.teaching_persona ?? '') ||
    d.teaching_notes !== (track.teaching_notes ?? '')
  )
}

function isCourseDirty(course) {
  const d = courseDrafts[course.course_id]
  return !!d && d.teaching_notes !== (course.teaching_notes ?? '')
}

function overrideCount(track) {
  return track.courses.filter((c) => c.teaching_notes || c.teaching_persona).length
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}

onMounted(async () => {
  try {
    tracks.value = await apiClient.get('/operator/courses/tracks')
    for (const t of tracks.value) {
      seedTrackDraft(t)
      t.courses.forEach(seedCourseDraft)
    }
  } catch (e) {
    loadError.value = e.message || 'Failed to load subjects.'
  } finally {
    loading.value = false
  }
})

async function saveTrack(track) {
  if (savingKey.value) return
  savingKey.value = track.track
  errors[track.track] = ''
  try {
    const updated = await apiClient.put(
      `/operator/courses/tracks/${track.track}/teaching`,
      { ...drafts[track.track] }
    )
    // Replace from the server rather than echoing the draft: it trims and
    // turns empty strings into null, so a local copy would read as permanently
    // dirty.
    Object.assign(track, updated)
    seedTrackDraft(track)
    showSuccess(`Saved — every ${track.label.toLowerCase()} lesson will be taught this way`)
  } catch (e) {
    errors[track.track] = e.message || 'Could not save.'
  } finally {
    savingKey.value = null
  }
}

function discardTrack(track) {
  seedTrackDraft(track)
  errors[track.track] = ''
}

async function saveCourse(track, course) {
  if (savingKey.value) return
  savingKey.value = course.course_id
  errors[course.course_id] = ''
  try {
    const updated = await apiClient.put(`/operator/courses/${course.course_id}/teaching`, {
      teaching_notes: courseDrafts[course.course_id].teaching_notes,
    })
    Object.assign(course, updated)
    seedCourseDraft(course)
    showSuccess(
      updated.teaching_notes
        ? `"${course.title}" now has its own instructions`
        : `"${course.title}" is back to the ${track.label.toLowerCase()} default`
    )
  } catch (e) {
    errors[course.course_id] = e.message || 'Could not save.'
  } finally {
    savingKey.value = null
  }
}
</script>
