<template>
  <div>
    <p class="text-xs text-gray-500 mb-3">
      Drag your own tasks between columns. Put your name down for anything unassigned — the organiser decides who takes it.
    </p>

    <!-- Stacks on phones, three columns from md up. The operator board is
         laptop-only in practice; this one has to survive a phone, so the
         columns become sections rather than shrinking. -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div v-for="col in COLUMNS" :key="col.status" class="bg-gray-50 rounded-xl p-2.5">
        <h4 :class="['text-xs font-semibold mb-2 flex items-center justify-between', col.headerClass]">
          <span>{{ col.label }}</span>
          <span class="text-gray-400 font-normal">{{ columns[col.status].length }}</span>
        </h4>

        <draggable
          :list="columns[col.status]"
          group="volunteer-tasks"
          item-key="task_id"
          :move="onMove"
          class="space-y-2 min-h-[48px]"
          @change="(e) => onChange(e, col.status)"
        >
          <template #item="{ element: task }">
            <div
              :class="[
                'rounded-lg border p-2.5 bg-white',
                task.kind === 'mine'   ? 'border-purple-300 ring-1 ring-purple-200 cursor-grab active:cursor-grabbing' : '',
                task.kind === 'open'   ? 'border-dashed border-gray-300 hover:border-purple-300' : '',
                task.kind === 'locked' ? 'border-gray-200 opacity-70' : '',
              ]"
            >
              <div class="flex items-start gap-2">
                <!-- The padlock means "someone else holds this", which is the
                     only genuinely closed state now that unassigned tasks are
                     open to everyone. -->
                <span v-if="task.kind === 'locked'" class="mt-0.5 text-gray-300 text-[11px]" title="Someone else is doing this">&#128274;</span>
                <div class="min-w-0 flex-1">
                  <p :class="['text-sm', task.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-900']">
                    {{ task.title }}
                  </p>
                  <p v-if="task.description" class="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{{ task.description }}</p>

                  <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span v-if="task.role" class="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-medium">
                      {{ task.role }}
                    </span>
                    <span v-if="task.kind === 'mine'" class="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-600 text-white font-medium">
                      You
                    </span>
                    <span v-else-if="task.assignee_name" class="text-[10px] text-gray-400">{{ task.assignee_name }}</span>

                    <!-- needs_help is now a highlight, not a gate: every open
                         task can be offered for, this one is just being asked
                         about. -->
                    <span v-if="task.kind === 'open' && task.needs_help" class="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-medium">
                      Help needed
                    </span>
                    <span v-if="task.kind === 'open' && task.interest_count > 0" class="text-[10px] text-gray-400">
                      {{ task.interest_count }} interested
                    </span>
                  </div>

                  <!-- Offering to help and taking the offer back are the same
                       control in two states, so the card never grows a second
                       button that only appears once you've pressed the first. -->
                  <template v-if="task.kind === 'open'">
                    <button
                      v-if="!task.interested"
                      @click="$emit('express-interest', task)"
                      :disabled="busyTaskId === task.task_id"
                      class="mt-2 w-full text-[11px] px-2 py-1 rounded-md bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
                    >
                      {{ busyTaskId === task.task_id ? 'Sending…' : "I'm interested" }}
                    </button>
                    <div v-else class="mt-2 flex items-center justify-between gap-2">
                      <span class="text-[11px] text-purple-700 font-medium">✓ Interest sent</span>
                      <button
                        @click="$emit('withdraw-interest', task)"
                        :disabled="busyTaskId === task.task_id"
                        class="text-[11px] px-2 py-1 rounded-md border border-gray-300 text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {{ busyTaskId === task.task_id ? '…' : 'Withdraw' }}
                      </button>
                    </div>
                  </template>
                </div>
              </div>
            </div>
          </template>
        </draggable>

        <p v-if="columns[col.status].length === 0" class="text-[11px] text-gray-400 text-center py-2">Empty</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue'
import draggable from 'vuedraggable'

const props = defineProps({
  shift: { type: Object, required: true },
  busyTaskId: { type: [Number, String], default: null },
})

const emit = defineEmits(['express-interest', 'withdraw-interest', 'set-status'])

const COLUMNS = [
  { status: 'todo', label: 'To Do', headerClass: 'text-red-600' },
  { status: 'in_progress', label: 'In Progress', headerClass: 'text-orange-500' },
  { status: 'done', label: 'Done', headerClass: 'text-green-600' },
]

const columns = reactive({ todo: [], in_progress: [], done: [] })

// The API already separates the volunteer's own work from what's open to
// offer for from what someone else holds; tagging each task with which it is
// lets one board render all three without re-deriving permissions here.
function build() {
  const tagged = [
    ...(props.shift.tasks ?? []).map(t => ({ ...t, kind: 'mine' })),
    ...(props.shift.open_tasks ?? []).map(t => ({ ...t, kind: 'open' })),
    ...(props.shift.board_tasks ?? []).map(t => ({ ...t, kind: 'locked' })),
  ]
  for (const col of COLUMNS) {
    columns[col.status] = tagged.filter(t => t.status === col.status)
  }
}

watch(() => props.shift, build, { immediate: true, deep: true })

// Only the volunteer's own tasks move. Returning false here is what stops a
// drag before it starts, so a card they don't hold never appears to lift — the
// whole reason a permissioned board is worth the effort rather than a board
// that silently rejects half its cards on drop. Registering interest
// deliberately does not make a card draggable: wanting a task isn't holding
// it, and only the operator can change that.
function onMove(evt) {
  return evt.draggedContext.element.kind === 'mine'
}

function onChange(evt, status) {
  const moved = evt.added?.element
  if (!moved || moved.kind !== 'mine') return
  emit('set-status', moved, status)
}
</script>
