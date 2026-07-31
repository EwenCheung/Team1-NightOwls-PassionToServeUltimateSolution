<template>
  <div>
    <div v-if="loading" class="text-center text-gray-500 py-8">Loading tasks…</div>

    <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div v-for="col in COLUMNS" :key="col.status" class="bg-gray-50 rounded-xl p-3">
        <h3 :class="['font-semibold mb-3', col.headerClass]">{{ col.label }}</h3>

        <div v-if="col.status === 'todo'" class="flex gap-2 mb-3">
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

        <draggable
          v-model="columns[col.status]"
          group="tasks"
          item-key="task_id"
          handle=".drag-handle"
          class="space-y-2 min-h-[60px]"
          @change="persistOrder"
        >
          <template #item="{ element: task }">
            <TaskCard
              :task="task"
              @delete="deleteTask(task)"
              @toggle-needs-help="(val) => toggleNeedsHelp(task, val)"
              @update-title="(title) => updateTitle(task, title)"
            />
          </template>
        </draggable>

        <p v-if="columns[col.status].length === 0" class="text-xs text-gray-400 text-center mt-2">No tasks</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import draggable from 'vuedraggable'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'
import TaskCard from './TaskCard.vue'

const props = defineProps({
  eventId: { type: [Number, String], required: true }
})

const { showError } = useToast()

const COLUMNS = [
  { status: 'todo', label: 'To Do', headerClass: 'text-red-600' },
  { status: 'in_progress', label: 'In Progress', headerClass: 'text-orange-500' },
  { status: 'done', label: 'Done', headerClass: 'text-yellow-500' },
]

const columns = reactive({ todo: [], in_progress: [], done: [] })
const loading = ref(false)
const newTaskTitle = ref('')
const adding = ref(false)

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
</script>
