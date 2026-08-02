<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-3xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="Volunteer"
        title="My"
        highlight="shifts"
        lede="What you've signed up for, when it starts, and the tasks you're holding. Tap a shift to see its board."
        accent="teal"
      />

      <div v-if="loading" class="flex justify-center py-20">
        <LoadingScreen />
      </div>

      <StateBlock v-else-if="error" variant="error" title="Something went wrong" :description="error" />

      <div v-else-if="shifts.length === 0" class="text-center py-20 text-ink-soft">
        No upcoming shifts. <RouterLink to="/volunteer/opportunities" class="text-brand hover:underline">Browse opportunities →</RouterLink>
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="shift in shifts"
          :key="shift.assignment_id"
          role="button"
          tabindex="0"
          @click="activeShift = shift"
          @keydown.enter="activeShift = shift"
          @keydown.space.prevent="activeShift = shift"
          class="ps-card ps-hover-lift flex cursor-pointer gap-4 p-5"
        >
          <!-- Date block -->
          <div class="w-16 flex-shrink-0 rounded-2xl border-2 border-line bg-lime py-2.5 text-center">
            <p class="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-ink/70">{{ monthShort(shift.start_ts) }}</p>
            <p class="ps-display text-3xl">{{ dayNum(shift.start_ts) }}</p>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <h2 class="ps-display text-xl">{{ shift.title }}</h2>
              <span :class="statusClass(shift.status)" class="flex-shrink-0 rounded-full border-2 px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.08em]">
                {{ capitalize(shift.status) }}
              </span>
            </div>
            <p class="ps-eyebrow mt-1.5 text-teal-deep">{{ shift.operator_name }}</p>
            <p class="text-xs text-ink-soft mt-1">
              {{ formatTime(shift.start_ts) }} – {{ formatTime(shift.end_ts) }}
              <span v-if="shift.location"> · {{ shift.location }}</span>
            </p>

            <div class="flex items-center justify-between gap-2 mt-1">
              <!-- Prefer real task role tags; fall back to a task count, since
                   falling back to task titles produces a sentence, not a label. -->
              <p v-if="summaryLine(shift)" class="ps-eyebrow text-teal-deep">{{ summaryLine(shift) }}</p>
              <span v-else class="text-xs font-semibold text-ink-soft">No tasks yet</span>
              <span class="text-base font-bold text-ink-soft">›</span>
            </div>

            <p v-if="shift.help_tasks?.length" class="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border-2 border-line bg-coral px-2.5 py-0.5 text-xs font-bold text-ink">
              {{ shift.help_tasks.length }} task{{ shift.help_tasks.length === 1 ? '' : 's' }} need help
            </p>

            <!-- Photo upload appears only once the shift is over. Kept
                 outside the card's click target so opening the uploader
                 doesn't also open the shift detail modal. -->
            <div v-if="hasEnded(shift)" class="mt-4" @click.stop>
              <button
                v-if="openUploadFor !== shift.event_id"
                type="button"
                class="ps-btn ps-btn-ghost !min-h-10 !text-sm"
                @click="openUploadFor = shift.event_id"
              >
                📷 Add photos from this event
              </button>
              <EventPhotoUpload
                v-else
                :event-id="shift.event_id"
                role="volunteer"
              />
            </div>
          </div>
        </div>
      </div>
    </main>

    <ShiftDetailModal
      v-if="activeShift"
      :shift="activeShift"
      :busy-task-id="busyTaskId"
      @close="activeShift = null"
      @claim="claimTask"
      @set-status="setTaskStatus"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import ShiftDetailModal from '@/components/Modal/ShiftDetailModal.vue'
import EventPhotoUpload from '@/components/Blog/EventPhotoUpload.vue'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'

const shifts = ref([])
const loading = ref(true)
const error = ref('')
const activeShift = ref(null)

// Which shift's photo uploader is expanded. One at a time: the card list is
// the main thing on this page and four open uploaders would bury it.
const openUploadFor = ref(null)

const hasEnded = (shift) => !!shift?.end_ts && new Date(shift.end_ts) < new Date()
const busyTaskId = ref(null)

const { showSuccess, showError, showInfo } = useToast()

onMounted(async () => {
  try {
    shifts.value = await apiClient.get('/volunteer/shifts')
  } catch (e) {
    error.value = e.message || 'Failed to load shifts.'
  } finally {
    loading.value = false
  }
})

function summaryLine(shift) {
  if (shift.roles?.length) return shift.roles.join(', ')
  const n = shift.tasks?.length ?? 0
  if (n === 0) return ''
  return `${n} task${n === 1 ? '' : 's'} · ${shift.tasks_done ?? 0} done`
}

async function claimTask(task) {
  if (busyTaskId.value) return
  busyTaskId.value = task.task_id
  const shift = activeShift.value
  try {
    const claimed = await apiClient.patch(`/volunteer/tasks/${task.task_id}/claim`)
    moveOutOfHelp(shift, task.task_id)
    // Drop the board's `kind` tag before storing — it's a render-time label,
    // not part of the task, and the board re-derives it anyway.
    const { kind, ...clean } = task
    shift.tasks.push({ ...clean, status: claimed.status ?? 'todo' })
    showSuccess("Task claimed — it's yours now")
  } catch (e) {
    // 409 means someone else got there first. The task genuinely isn't
    // available any more, so drop it from the list rather than leaving a
    // button that can only fail again.
    if (e.status === 409) {
      moveOutOfHelp(shift, task.task_id)
      showInfo('That task has already been taken')
    } else {
      console.error('Failed to claim task:', e)
      showError(e.message || 'Could not claim that task')
    }
  } finally {
    busyTaskId.value = null
  }
}

function moveOutOfHelp(shift, taskId) {
  const i = shift.help_tasks.findIndex(t => t.task_id === taskId)
  if (i !== -1) shift.help_tasks.splice(i, 1)
}

async function setTaskStatus(task, status) {
  if (busyTaskId.value) return
  // The board hands back a tagged copy of the task, not the object in
  // shift.tasks — mutating the copy would leave the source stale and the card
  // would snap back on the next rebuild. Always update the original.
  const source = activeShift.value.tasks.find(t => t.task_id === task.task_id)
  if (!source) return
  const previous = source.status
  if (previous === status) return

  source.status = status                     // optimistic
  recountDone(activeShift.value)
  busyTaskId.value = task.task_id
  try {
    await apiClient.patch(`/volunteer/tasks/${task.task_id}/status`, { status })
  } catch (e) {
    console.error('Failed to update task status:', e)
    source.status = previous
    recountDone(activeShift.value)
    showError('Could not update that task')
  } finally {
    busyTaskId.value = null
  }
}

function recountDone(shift) {
  shift.tasks_done = shift.tasks.filter(t => t.status === 'done').length
}

function monthShort(ts) { return new Date(ts).toLocaleDateString('en-SG', { month: 'short' }) }
function dayNum(ts)      { return new Date(ts).getDate() }
function formatTime(ts)  { return new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' }) }
function capitalize(s)   { return s ? s[0].toUpperCase() + s.slice(1) : '' }

function statusClass(status) {
  return {
    pending:   'bg-sun/30 text-sun-deep border-sun/50',
    confirmed: 'bg-lime text-ink border-line',
    completed: 'bg-brand-tint text-brand-deep border-brand/25',
    cancelled: 'bg-coral/20 text-coral-deep border-coral/40',
  }[status] ?? 'bg-canvas-deep text-ink-soft border-line/15'
}
</script>
