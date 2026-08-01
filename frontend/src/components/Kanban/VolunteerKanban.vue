<template>
  <div>
    <p class="mb-4 flex w-fit items-center gap-2 rounded-full border-2 border-line/10 bg-canvas-deep/60 px-3.5 py-2 text-xs font-semibold text-ink-soft">
      Drag your own tasks between columns. Tasks held by someone else are shown for context and can't be moved.
    </p>

    <!-- Stacks on phones, three columns from md up. The operator board is
         laptop-only in practice; this one has to survive a phone, so the
         columns become sections rather than shrinking. -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div v-for="col in COLUMNS" :key="col.status" class="rounded-2xl border-2 border-line/10 bg-canvas p-3">
        <h4 class="ps-eyebrow mb-3 !text-ink">
          <span class="h-2.5 w-2.5 rounded-full border border-line" :class="col.dotClass" aria-hidden="true"></span>
          {{ col.label }}
          <span class="ml-auto text-ink-soft">{{ columns[col.status].length }}</span>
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
                'ps-card !rounded-2xl p-3',
                task.kind === 'mine'      ? '!bg-lime-tint cursor-grab active:cursor-grabbing' : '',
                task.kind === 'claimable' ? '!bg-coral/15' : '',
                task.kind === 'locked'    ? '!border-line/20 opacity-60 cursor-not-allowed' : '',
              ]"
            >
              <div class="flex items-start gap-2">
                <span v-if="task.kind === 'locked'" class="mt-0.5 text-ink-soft text-[11px]" title="Not your task">&#128274;</span>
                <div class="min-w-0 flex-1">
                  <p :class="['text-sm', task.status === 'done' ? 'text-ink-soft line-through' : 'text-ink']">
                    {{ task.title }}
                  </p>
                  <p v-if="task.description" class="text-[11px] text-ink-soft mt-0.5 line-clamp-2">{{ task.description }}</p>

                  <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span v-if="task.role" class="rounded-full border border-brand/25 bg-brand-tint px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-brand-deep">
                      {{ task.role }}
                    </span>
                    <span v-if="task.kind === 'mine'" class="rounded-full border-2 border-line bg-lime px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink">
                      You
                    </span>
                    <span v-else-if="task.assignee_name" class="text-[10px] text-ink-soft">{{ task.assignee_name }}</span>
                    <span v-else-if="task.kind === 'locked'" class="text-[10px] text-ink-soft">unassigned</span>
                  </div>

                  <button
                    v-if="task.kind === 'claimable'"
                    @click="$emit('claim', task)"
                    :disabled="busyTaskId === task.task_id"
                    class="ps-btn ps-btn-primary mt-2.5 w-full !min-h-9 !text-[11px]"
                  >
                    {{ busyTaskId === task.task_id ? 'Claiming…' : "I'll do it" }}
                  </button>
                </div>
              </div>
            </div>
          </template>
        </draggable>

        <p v-if="columns[col.status].length === 0" class="text-[11px] text-ink-soft text-center py-2">Empty</p>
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

const emit = defineEmits(['claim', 'set-status'])

// Same three statuses and the same dot treatment as the operator board —
// the point of moving volunteers off the checklist was to stop having two
// vocabularies for one set of states, so the visual language matches too.
const COLUMNS = [
  { status: 'todo', label: 'To Do', dotClass: 'bg-white' },
  { status: 'in_progress', label: 'In Progress', dotClass: 'bg-sun' },
  { status: 'done', label: 'Done', dotClass: 'bg-lime' },
]

const columns = reactive({ todo: [], in_progress: [], done: [] })

// The API already separates the volunteer's own work from what's claimable
// from the rest of the board; tagging each task with which it is lets one
// board render all three without re-deriving permissions in the template.
function build() {
  const tagged = [
    ...(props.shift.tasks ?? []).map(t => ({ ...t, kind: 'mine' })),
    ...(props.shift.help_tasks ?? []).map(t => ({ ...t, kind: 'claimable' })),
    ...(props.shift.board_tasks ?? []).map(t => ({ ...t, kind: 'locked' })),
  ]
  for (const col of COLUMNS) {
    columns[col.status] = tagged.filter(t => t.status === col.status)
  }
}

watch(() => props.shift, build, { immediate: true, deep: true })

// Only the volunteer's own tasks move. Returning false here is what stops a
// drag before it starts, so a locked card never appears to lift — the whole
// reason a permissioned board is worth the effort rather than a board that
// silently rejects half its cards on drop.
function onMove(evt) {
  return evt.draggedContext.element.kind === 'mine'
}

function onChange(evt, status) {
  const moved = evt.added?.element
  if (!moved || moved.kind !== 'mine') return
  emit('set-status', moved, status)
}
</script>
