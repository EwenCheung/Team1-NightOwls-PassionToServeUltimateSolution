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

      <StateBlock
        v-else-if="shifts.length === 0"
        title="Nothing on your calendar yet"
        description="Pick up one shift and it shows here with its board, your tasks and the people you'll be working alongside."
      >
        <RouterLink to="/volunteer/opportunities" class="ps-btn ps-btn-lime">See what needs help</RouterLink>
      </StateBlock>

      <template v-else>
        <!-- Volunteers are the one role without a calendar page, so this is
             how a shift reaches the calendar app they actually check. -->
        <div class="mb-4 flex justify-end">
          <button
            @click="exportShifts"
            :disabled="exporting"
            class="ps-btn ps-btn-ghost !min-h-9 !text-xs"
            title="Download your shifts as a calendar file (.ics)"
          >
            {{ exporting ? 'Exporting…' : 'Add to calendar (.ics)' }}
          </button>
        </div>

      <div class="space-y-4">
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
              {{ formatShiftTimeRange(shift.start_ts, shift.end_ts) }}
              <span v-if="shift.location"> · {{ shift.location }}</span>
            </p>

            <div class="flex items-center justify-between gap-2 mt-1">
              <!-- Prefer real task role tags; fall back to a task count, since
                   falling back to task titles produces a sentence, not a label. -->
              <p v-if="summaryLine(shift)" class="ps-eyebrow text-teal-deep">{{ summaryLine(shift) }}</p>
              <span v-else class="text-xs font-semibold text-ink-soft">Tasks coming soon</span>
              <span class="text-base font-bold text-ink-soft">›</span>
            </div>

            <p v-if="helpCount(shift)" class="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border-2 border-line bg-coral px-2.5 py-0.5 text-xs font-bold text-ink">
              {{ helpCount(shift) }} task{{ helpCount(shift) === 1 ? ' needs' : 's need' }} help
            </p>
            <p v-else-if="shift.open_tasks?.length" class="mt-2 text-xs font-semibold text-ink-soft">
              {{ shift.open_tasks.length }} task{{ shift.open_tasks.length === 1 ? '' : 's' }} still unassigned
            </p>

            <!-- Assignment is the only upload requirement. Kept outside the
                 card's click target so opening the uploader doesn't also
                 open the shift detail modal. -->
            <div class="mt-4" @click.stop>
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
      </template>
    </main>

    <ShiftDetailModal
      v-if="activeShift"
      :shift="activeShift"
      :busy-task-id="busyTaskId"
      @close="activeShift = null"
      @express-interest="expressInterest"
      @withdraw-interest="withdrawInterest"
      @set-status="setTaskStatus"
    />
  </div>
</template>

<script setup>
import { SG_TZ } from '@/utils/datetime'
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import ShiftDetailModal from '@/components/Modal/ShiftDetailModal.vue'
import EventPhotoUpload from '@/components/Blog/EventPhotoUpload.vue'
import { apiClient } from '@/utils/api'
import { downloadIcs } from '@/utils/downloadIcs'
import { useToast } from '@/composables/useToast'

const shifts = ref([])
const loading = ref(true)
const error = ref('')
const activeShift = ref(null)

// Which shift's photo uploader is expanded. One at a time: the card list is
// the main thing on this page and four open uploaders would bury it.
const openUploadFor = ref(null)

const busyTaskId = ref(null)
const exporting = ref(false)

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

// needs_help no longer gates who may offer for a task, so it's only a
// priority signal now — worth its own louder line, with the plain unassigned
// count as the quieter fallback.
function helpCount(shift) {
  return (shift.open_tasks ?? []).filter(t => t.needs_help).length
}

async function exportShifts() {
  if (exporting.value) return
  exporting.value = true
  try {
    await downloadIcs('/volunteer/shifts/export', 'my_shifts.ics')
    showSuccess('Shifts downloaded — open the file to add them to your calendar')
  } catch (e) {
    console.error('Failed to export shifts:', e)
    showError(e.message || 'Could not export your shifts')
  } finally {
    exporting.value = false
  }
}

function summaryLine(shift) {
  if (shift.roles?.length) return shift.roles.join(', ')
  const n = shift.tasks?.length ?? 0
  if (n === 0) return ''
  return `${n} task${n === 1 ? '' : 's'} · ${shift.tasks_done ?? 0} done`
}

// Registering interest doesn't assign anything — the operator decides — so
// the card stays in the open column and only its own state flips. That's the
// whole visible difference from the old self-claiming flow.
async function expressInterest(task) {
  if (busyTaskId.value) return
  const source = findOpen(activeShift.value, task.task_id)
  if (!source || source.interested) return

  source.interested = true                       // optimistic
  source.interest_count = (source.interest_count ?? 0) + 1
  busyTaskId.value = task.task_id
  try {
    await apiClient.post(`/volunteer/tasks/${task.task_id}/interest`)
    showSuccess("Interest sent — the organiser will confirm who takes it")
  } catch (e) {
    source.interested = false
    source.interest_count = Math.max(0, (source.interest_count ?? 1) - 1)
    // 409 means the operator assigned it while the card was on screen. The
    // task isn't open any more and no local edit can express that correctly
    // (we don't know who got it), so re-read rather than guess.
    if (e.status === 409) {
      showInfo('That task has just been assigned to someone')
      await refreshShifts()
    } else {
      console.error('Failed to register interest:', e)
      showError(e.message || 'Could not register your interest')
    }
  } finally {
    busyTaskId.value = null
  }
}

async function withdrawInterest(task) {
  if (busyTaskId.value) return
  const source = findOpen(activeShift.value, task.task_id)
  if (!source || !source.interested) return

  source.interested = false                      // optimistic
  source.interest_count = Math.max(0, (source.interest_count ?? 1) - 1)
  busyTaskId.value = task.task_id
  try {
    await apiClient.delete(`/volunteer/tasks/${task.task_id}/interest`)
  } catch (e) {
    console.error('Failed to withdraw interest:', e)
    source.interested = true
    source.interest_count = (source.interest_count ?? 0) + 1
    showError('Could not withdraw your interest')
  } finally {
    busyTaskId.value = null
  }
}

function findOpen(shift, taskId) {
  return shift?.open_tasks?.find(t => t.task_id === taskId) ?? null
}

// Re-reads the whole list and re-points the open modal at the fresh copy, so
// the board the volunteer is looking at doesn't keep rendering stale objects.
async function refreshShifts() {
  const openId = activeShift.value?.assignment_id
  try {
    shifts.value = await apiClient.get('/volunteer/shifts')
    if (openId) activeShift.value = shifts.value.find(s => s.assignment_id === openId) ?? null
  } catch (e) {
    console.error('Failed to refresh shifts:', e)
  }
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

function monthShort(ts) { return new Date(ts).toLocaleDateString('en-SG', { month: 'short', timeZone: SG_TZ }) }
function dayNum(ts)      { return new Date(ts).getDate() }
function formatTime(ts)  { return new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', timeZone: SG_TZ }) }

function formatShiftTimeRange(startTs, endTs) {
  const start = new Date(startTs)
  const end = new Date(endTs)
  const sameDay = start.toLocaleDateString('en-CA') === end.toLocaleDateString('en-CA')

  if (sameDay) return `${formatTime(startTs)} – ${formatTime(endTs)}`

  const dateTime = (date) => date.toLocaleString('en-SG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${dateTime(start)} – ${dateTime(end)}`
}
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
