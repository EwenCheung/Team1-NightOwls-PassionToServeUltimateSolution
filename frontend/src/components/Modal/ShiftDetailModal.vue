<template>
  <div class="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto" @click="$emit('close')">
    <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg my-auto max-h-[90vh] overflow-y-auto" @click.stop>
      <!-- Poster / header -->
      <div class="relative">
        <img v-if="shift.poster" :src="shift.poster" alt="" class="w-full h-40 object-cover rounded-t-2xl" />
        <div v-else class="w-full h-24 bg-purple-50 rounded-t-2xl"></div>
        <button
          @click="$emit('close')"
          class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-gray-600"
          aria-label="Close"
        >&times;</button>
      </div>

      <div class="p-5 space-y-5">
        <div>
          <div class="flex items-start justify-between gap-3">
            <h2 class="text-lg font-bold text-gray-900">{{ shift.title }}</h2>
            <span :class="statusClass" class="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0">
              {{ capitalize(shift.status) }}
            </span>
          </div>
          <p v-if="shift.subheader" class="text-sm text-gray-500 mt-1">{{ shift.subheader }}</p>
        </div>

        <!-- When / where / who -->
        <div class="space-y-1.5 text-sm text-gray-600">
          <p>🗓 {{ formatDate(shift.start_ts) }}, {{ formatTime(shift.start_ts) }} – {{ formatTime(shift.end_ts) }}</p>
          <p v-if="shift.location">📍 {{ shift.location }}</p>
          <p>
            👤 Organised by <span class="font-medium text-gray-800">{{ shift.operator_name }}</span>
            <a v-if="shift.operator_email" :href="`mailto:${shift.operator_email}`" class="text-purple-600 hover:underline ml-1">
              {{ shift.operator_email }}
            </a>
          </p>
        </div>

        <p v-if="shift.description" class="text-sm text-gray-600 whitespace-pre-line border-t border-gray-100 pt-4">
          {{ shift.description }}
        </p>

        <!-- My tasks -->
        <div class="border-t border-gray-100 pt-4">
          <h3 class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">My tasks</h3>

          <p v-if="shift.tasks.length === 0" class="text-sm text-gray-400">
            No specific tasks assigned yet — your organiser will add them closer to the date.
          </p>

          <ul v-else class="space-y-2">
            <li
              v-for="task in shift.tasks"
              :key="task.task_id"
              class="flex gap-3 items-start rounded-lg border border-gray-200 p-3"
            >
              <input
                type="checkbox"
                :checked="task.status === 'done'"
                :disabled="busyTaskId === task.task_id"
                @change="$emit('set-status', task, task.status === 'done' ? 'in_progress' : 'done')"
                class="mt-0.5 h-4 w-4 accent-purple-600 cursor-pointer disabled:opacity-50"
                :aria-label="`Mark ${task.title} as done`"
              />
              <div class="min-w-0 flex-1">
                <p :class="['text-sm font-medium', task.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-900']">
                  {{ task.title }}
                </p>
                <p v-if="task.description" class="text-xs text-gray-500 mt-0.5">{{ task.description }}</p>
                <div class="flex items-center gap-2 mt-1">
                  <span v-if="task.role" class="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-medium">
                    {{ task.role }}
                  </span>
                  <span class="text-[10px] text-gray-400">{{ statusLabel(task.status) }}</span>
                </div>
              </div>
            </li>
          </ul>
        </div>

        <!-- Open tasks needing help — hidden entirely when there are none -->
        <div v-if="shift.help_tasks.length > 0" class="border-t border-gray-100 pt-4">
          <h3 class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Needs help</h3>
          <p class="text-xs text-gray-400 mb-2">Nobody has picked these up yet.</p>

          <ul class="space-y-2">
            <li
              v-for="task in shift.help_tasks"
              :key="task.task_id"
              class="flex gap-3 items-start rounded-lg border border-red-200 bg-red-50/40 p-3"
            >
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium text-gray-900">{{ task.title }}</p>
                <p v-if="task.description" class="text-xs text-gray-500 mt-0.5">{{ task.description }}</p>
                <span v-if="task.role" class="inline-block text-[10px] px-1.5 py-0.5 rounded-full bg-white text-gray-600 font-medium mt-1">
                  {{ task.role }}
                </span>
              </div>
              <button
                @click="$emit('claim', task)"
                :disabled="busyTaskId === task.task_id"
                class="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
              >
                {{ busyTaskId === task.task_id ? 'Claiming…' : "I'll do it" }}
              </button>
            </li>
          </ul>
        </div>

        <!-- The rest of the event's board: visible so volunteers can see how
             the event is coming together, but not theirs to move. -->
        <div v-if="shift.board_tasks?.length" class="border-t border-gray-100 pt-4">
          <button
            @click="showBoard = !showBoard"
            class="w-full flex items-center justify-between text-left"
          >
            <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Rest of the board ({{ shift.board_tasks.length }})
            </span>
            <span class="text-xs text-gray-400">{{ showBoard ? 'Hide' : 'Show' }}</span>
          </button>

          <ul v-if="showBoard" class="space-y-1.5 mt-2">
            <li
              v-for="task in shift.board_tasks"
              :key="task.task_id"
              class="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2"
            >
              <span :class="['mt-1 h-1.5 w-1.5 rounded-full flex-shrink-0', dotClass(task.status)]"></span>
              <div class="min-w-0 flex-1">
                <p :class="['text-sm', task.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-700']">
                  {{ task.title }}
                </p>
                <p class="text-[10px] text-gray-400 mt-0.5">
                  {{ statusLabel(task.status) }}
                  <span v-if="task.assignee_name"> · {{ task.assignee_name }}</span>
                  <span v-else> · unassigned</span>
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  shift: { type: Object, required: true },
  busyTaskId: { type: [Number, String], default: null },
})

const emit = defineEmits(['close', 'claim', 'set-status'])

// Collapsed by default: the volunteer's own work is the point of this screen,
// and the full board is context they can open when they want it.
const showBoard = ref(false)

const statusClass = computed(() => ({
  pending:   'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}[props.shift.status] ?? 'bg-gray-100 text-gray-600'))

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : '' }
function formatDate(ts) { return new Date(ts).toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' }) }
function formatTime(ts) { return new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' }) }
function statusLabel(s) { return { todo: 'To do', in_progress: 'In progress', done: 'Done' }[s] ?? s }
function dotClass(s) { return { todo: 'bg-gray-300', in_progress: 'bg-orange-400', done: 'bg-green-500' }[s] ?? 'bg-gray-300' }

function trapEsc(e) { if (e.key === 'Escape') emit('close') }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))
</script>
