<template>
  <div>
    <div v-if="loading" class="text-center text-ink-soft py-8">Loading tasks…</div>

    <template v-else>
      <!-- There is deliberately no per-task privacy setting: a to-do list is
           work that needs doing, and volunteers are who does it. This notice
           is the whole mitigation — the risk was never that organisers keep
           secrets, it was writing something sensitive without realising who
           could read it. Saying so once here removes that surprise without
           taxing every task with a privacy decision. -->
      <p class="mb-4 flex w-fit items-center gap-2 rounded-full border-2 border-line/10 bg-canvas-deep/60 px-3.5 py-2 text-xs font-semibold text-ink-soft">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
        Volunteers signed up to this event can see these tasks.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div v-for="col in COLUMNS" :key="col.status" class="rounded-2xl border-2 border-line/10 bg-canvas p-3">
          <h3 class="ps-eyebrow mb-3 !text-ink">
            <span class="h-2.5 w-2.5 rounded-full border border-line" :class="col.dotClass" aria-hidden="true"></span>
            {{ col.label }}
            <span class="ml-auto text-ink-soft">{{ columns[col.status].length }}</span>
          </h3>

          <div v-if="col.status === 'todo'" class="space-y-2 mb-3">
            <div class="flex gap-2">
              <input
                v-model="newTaskTitle"
                @keydown.enter="addTask"
                placeholder="Add a task…"
                class="ps-input !min-h-10 flex-1 min-w-0 !rounded-xl !px-3 text-sm"
              />
              <button
                @click="addTask"
                :disabled="!newTaskTitle.trim() || adding"
                class="ps-btn ps-btn-primary !min-h-10 !px-4"
              >Add</button>
            </div>
            <button
              @click="generateTasks"
              :disabled="generating"
              class="ps-btn ps-btn-ghost !min-h-10 w-full !text-xs"
            >
              <span v-if="generating" class="h-3 w-3 animate-spin rounded-full border-2 border-brand border-t-transparent"></span>
              {{ generating ? 'Generating…' : 'Generate tasks with AI' }}
            </button>
          </div>

          <draggable
            v-model="columns[col.status]"
            group="tasks"
            item-key="task_id"
            class="space-y-2 min-h-[60px]"
            @change="persistOrder"
          >
            <template #item="{ element: task }">
              <TaskCard
                :task="task"
                :volunteers="volunteers"
                :operator-display-name="operatorDisplayName"
                @delete="deleteTask(task)"
                @toggle-needs-help="(val) => toggleNeedsHelp(task, val)"
                @update-title="(title) => updateTitle(task, title)"
                @assign-volunteer="(selection) => assignTask(task, selection)"
                @open-details="activeTask = task"
              />
            </template>
          </draggable>

          <p v-if="columns[col.status].length === 0" class="mt-3 text-center text-xs font-semibold text-ink-soft">Nothing here — drag a task across</p>
        </div>
      </div>
    </template>

    <TaskDetailModal
      v-if="activeTask"
      :task="activeTask"
      :volunteers="volunteers"
      :assignment-counts="assignmentCounts"
      :operator-display-name="operatorDisplayName"
      @close="activeTask = null"
      @toggle-needs-help="(val) => toggleNeedsHelp(activeTask, val)"
      @assign-volunteer="(selection) => assignTask(activeTask, selection)"
    />

    <ConfirmUnregisterModal
      :visible="showRegenerateConfirm"
      title="Generate more tasks?"
      :message="`This board already has <strong>${totalTasks}</strong> task${totalTasks === 1 ? '' : 's'}. Generating again <strong>adds to</strong> them rather than replacing them. Exact repeats are filtered out, but similar-sounding tasks can still slip through.`"
      confirm-text="Generate more"
      cancel-text="Cancel"
      @confirm="confirmRegenerate"
      @cancel="showRegenerateConfirm = false"
    />
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import draggable from 'vuedraggable'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'
import { useAuth } from '@/composables/useAuth'
import TaskCard from './TaskCard.vue'
import TaskDetailModal from './TaskDetailModal.vue'
import ConfirmUnregisterModal from '@/components/Modal/ConfirmUnregisterModal.vue'

const props = defineProps({
  eventId: { type: [Number, String], required: true }
})

const { showError, showSuccess, showInfo } = useToast()
const { displayName: operatorDisplayName } = useAuth()

// The column is named in text and marked with a dot; the dot's colour is the
// secondary signal, never the only one. "To Do" was previously coral, which
// read as an error rather than a starting state.
const COLUMNS = [
  { status: 'todo', label: 'To Do', dotClass: 'bg-white' },
  { status: 'in_progress', label: 'In Progress', dotClass: 'bg-sun' },
  { status: 'done', label: 'Done', dotClass: 'bg-lime' },
]

const columns = reactive({ todo: [], in_progress: [], done: [] })
const loading = ref(false)
const newTaskTitle = ref('')
const adding = ref(false)
const generating = ref(false)
const showRegenerateConfirm = ref(false)
const volunteers = ref([])
const activeTask = ref(null)

async function loadVolunteers() {
  if (!props.eventId) return
  try {
    volunteers.value = await apiClient.get(`/operator/volunteer-assignments/${props.eventId}`)
  } catch (e) {
    console.error('Failed to load volunteers for assignment:', e)
  }
}

const totalTasks = computed(() =>
  COLUMNS.reduce((n, col) => n + columns[col.status].length, 0)
)

const assignmentCounts = computed(() => {
  const counts = {}
  for (const col of COLUMNS) {
    for (const t of columns[col.status]) {
      if (t.assigned_volunteer_id) counts[t.assigned_volunteer_id] = (counts[t.assigned_volunteer_id] || 0) + 1
    }
  }
  return counts
})

function sortIntoColumns(tasks) {
  columns.todo = tasks.filter(t => t.status === 'todo').sort((a, b) => a.sort_order - b.sort_order)
  columns.in_progress = tasks.filter(t => t.status === 'in_progress').sort((a, b) => a.sort_order - b.sort_order)
  columns.done = tasks.filter(t => t.status === 'done').sort((a, b) => a.sort_order - b.sort_order)
}

async function loadTasks() {
  if (!props.eventId) return
  loading.value = true
  try {
    const data = await apiClient.get(`/operator/tasks/event/${props.eventId}`)
    sortIntoColumns(data)
  } catch (e) {
    console.error('Failed to load tasks:', e)
    showError('Failed to load tasks')
  } finally {
    loading.value = false
  }
}

watch(() => props.eventId, loadTasks, { immediate: true })
watch(() => props.eventId, loadVolunteers, { immediate: true })

async function addTask() {
  const title = newTaskTitle.value.trim()
  if (!title || adding.value) return
  adding.value = true
  try {
    const created = await apiClient.post('/operator/tasks', { event_id: props.eventId, title })
    columns.todo.push(created)
    newTaskTitle.value = ''
  } catch (e) {
    console.error('Failed to add task:', e)
    showError('Failed to add task')
  } finally {
    adding.value = false
  }
}

// Generating on a board that already has tasks tops it up rather than
// replacing it. The server drops exact repeats, but the model can still word
// overlapping work differently enough to get through ("Set up laptops with
// Figma installed" vs "Test Figma installation on laptops"), so the board
// grows on every press. Confirming first turns an accidental double-press
// into a deliberate one — and matches the repo rule that AI actions need
// explicit human confirmation.
function generateTasks() {
  if (generating.value) return
  if (totalTasks.value > 0) {
    showRegenerateConfirm.value = true
    return
  }
  runGenerate()
}

function confirmRegenerate() {
  showRegenerateConfirm.value = false
  runGenerate()
}

async function runGenerate() {
  generating.value = true
  try {
    const created = await apiClient.post('/operator/tasks/generate', { event_id: props.eventId })
    // The server drops suggestions that repeat what's already on the board, so
    // a second press can legitimately come back with nothing to add.
    if (!created?.length) {
      showInfo('Nothing new to add — the board already covers this event')
      return
    }
    columns.todo.push(...created)
    showSuccess(`Added ${created.length} AI-generated task${created.length === 1 ? '' : 's'}`)
  } catch (e) {
    console.error('Failed to generate tasks:', e)
    showError(e.message || "Couldn't generate tasks — try again")
  } finally {
    generating.value = false
  }
}

async function persistOrder() {
  const updates = []
  for (const col of COLUMNS) {
    columns[col.status].forEach((task, index) => {
      updates.push({ task_id: task.task_id, status: col.status, sort_order: index })
    })
  }
  try {
    await apiClient.patch('/operator/tasks/reorder', { updates })
  } catch (e) {
    console.error('Failed to save task order:', e)
    showError('Failed to save task order')
    loadTasks()
  }
}

async function deleteTask(task) {
  const col = columns[task.status]
  const index = col.findIndex(t => t.task_id === task.task_id)
  if (index !== -1) col.splice(index, 1)
  try {
    await apiClient.delete(`/operator/tasks/${task.task_id}`)
  } catch (e) {
    console.error('Failed to delete task:', e)
    showError('Failed to delete task')
    loadTasks()
  }
}

async function toggleNeedsHelp(task, needsHelp) {
  task.needs_help = needsHelp
  try {
    await apiClient.patch(`/operator/tasks/${task.task_id}`, { needs_help: needsHelp })
  } catch (e) {
    console.error('Failed to update task:', e)
    showError('Failed to update task')
    task.needs_help = !needsHelp
  }
}

async function updateTitle(task, title) {
  const previous = task.title
  task.title = title
  try {
    await apiClient.patch(`/operator/tasks/${task.task_id}`, { title })
  } catch (e) {
    console.error('Failed to rename task:', e)
    showError('Failed to rename task')
    task.title = previous
  }
}

// selection is null (unassign), a volunteer_id (number), or the string
// 'operator' (self-assign to the event's own operator).
async function assignTask(task, selection) {
  const previous = {
    assigned_volunteer_id: task.assigned_volunteer_id,
    assigned_to_operator: task.assigned_to_operator,
    assignee_name: task.assignee_name,
  }

  let patchBody
  if (selection === 'operator') {
    task.assigned_volunteer_id = null
    task.assigned_to_operator = true
    task.assignee_name = operatorDisplayName.value
    patchBody = { assigned_to_operator: true }
  } else {
    const match = volunteers.value.find(v => v.volunteer_id === selection)
    task.assigned_volunteer_id = selection
    task.assigned_to_operator = false
    task.assignee_name = match?.volunteer_name ?? null
    patchBody = { assigned_volunteer_id: selection }
  }

  try {
    await apiClient.patch(`/operator/tasks/${task.task_id}`, patchBody)
  } catch (e) {
    console.error('Failed to assign task:', e)
    showError('Failed to assign task')
    Object.assign(task, previous)
  }
}
</script>
