<template>
  <div>
    <div v-if="loading" class="text-center text-gray-500 py-8">Loading tasks…</div>

    <template v-else>
      <!-- There is deliberately no per-task privacy setting: a to-do list is
           work that needs doing, and volunteers are who does it. This notice
           is the whole mitigation — the risk was never that organisers keep
           secrets, it was writing something sensitive without realising who
           could read it. Saying so once here removes that surprise without
           taxing every task with a privacy decision. -->
      <p class="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
        Volunteers signed up to this event can see these tasks.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div v-for="col in COLUMNS" :key="col.status" class="bg-gray-50 rounded-xl p-3">
          <h3 :class="['font-semibold mb-3', col.headerClass]">{{ col.label }}</h3>

          <div v-if="col.status === 'todo'" class="space-y-2 mb-3">
            <div class="flex gap-2">
              <input
                v-model="newTaskTitle"
                @keydown.enter="addTask"
                placeholder="Add a task…"
                class="flex-1 min-w-0 border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:border-purple-400"
              />
              <button
                @click="addTask"
                :disabled="!newTaskTitle.trim() || adding"
                class="px-3 py-1 rounded-lg bg-purple-600 text-white text-sm hover:bg-purple-700 disabled:opacity-50"
              >Add</button>
            </div>
            <button
              @click="generateTasks"
              :disabled="generating"
              class="w-full text-xs px-3 py-1.5 rounded-lg border border-purple-300 text-purple-700 hover:bg-purple-50 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <span v-if="generating" class="h-3 w-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin"></span>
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

          <p v-if="columns[col.status].length === 0" class="text-xs text-gray-400 text-center mt-2">No tasks</p>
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

const COLUMNS = [
  { status: 'todo', label: 'To Do', headerClass: 'text-red-600' },
  { status: 'in_progress', label: 'In Progress', headerClass: 'text-orange-500' },
  { status: 'done', label: 'Done', headerClass: 'text-green-600' },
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
