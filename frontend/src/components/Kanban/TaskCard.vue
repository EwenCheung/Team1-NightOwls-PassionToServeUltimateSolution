<template>
  <div
    class="relative group border rounded-xl p-3 bg-white shadow-sm transition-shadow duration-200 cursor-grab active:cursor-grabbing"
    :class="task.needs_help ? 'border-red-300 hover:border-red-400' : 'border-gray-300 hover:border-purple-400'"
  >
    <div class="flex items-start gap-2">
      <div class="flex-1 min-w-0">
        <input
          v-if="editing"
          v-model="draftTitle"
          class="w-full text-sm border-b border-purple-400 bg-transparent focus:outline-none"
          @blur="saveTitle"
          @keydown.enter="saveTitle"
          @keydown.esc="cancelEdit"
          @mousedown.stop
          @click.stop
          ref="titleInput"
        />
        <p v-else @click.stop="startEdit" @mousedown.stop class="text-sm text-gray-800 break-words cursor-text">
          {{ task.title }}
        </p>

        <span v-if="task.role" class="inline-block mt-1 text-[10px] font-medium text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
          {{ task.role }}
        </span>

        <div class="mt-2 relative" ref="dropdownRoot">
          <button
            type="button"
            @click.stop="open = !open"
            @mousedown.stop
            class="w-full flex items-center justify-between gap-2 text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white hover:border-purple-400 focus:outline-none focus:border-purple-400 transition-colors"
          >
            <span class="flex items-center gap-1.5 min-w-0">
              <span class="text-gray-500 shrink-0">In charge:</span>
              <span class="truncate" :class="selected ? 'text-gray-800' : 'text-gray-400'">
                {{ selected ? selected.name : 'Unassigned' }}
              </span>
              <span v-if="selected?.isOperator" class="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">Staff</span>
              <span v-else-if="selected" :class="scorePillClass(selected)" :title="matchTooltip(selected)" class="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                {{ scoreLabel(selected) }}
              </span>
            </span>
            <svg class="w-3.5 h-3.5 text-gray-400 shrink-0" :class="open ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clip-rule="evenodd" />
            </svg>
          </button>

          <div v-if="open" @click.stop @mousedown.stop
            class="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-56 overflow-y-auto">
            <button type="button" @click="choose(null)"
              class="w-full text-left px-2.5 py-1.5 text-xs text-gray-500 hover:bg-gray-50">
              Unassigned
            </button>
            <button type="button" @click="choose('operator')"
              class="w-full flex items-center gap-1.5 px-2.5 py-1.5 text-xs hover:bg-blue-50"
              :class="task.assigned_to_operator ? 'bg-blue-50' : ''">
              <span class="text-gray-800">Me ({{ operatorDisplayName }})</span>
              <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">Staff</span>
            </button>
            <button v-for="v in rankedVolunteers" :key="v.volunteer_id" type="button" @click="choose(v.volunteer_id)"
              class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-purple-50"
              :class="v.volunteer_id === task.assigned_volunteer_id ? 'bg-purple-50' : ''">
              <span class="flex items-center gap-1 min-w-0">
                <span class="truncate text-gray-800">{{ v.volunteer_name }}</span>
                <span v-if="v.interested" class="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700" title="Put their name down for this task">
                  volunteered
                </span>
              </span>
              <span :class="scorePillClass(v)" :title="matchTooltip(v)" class="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                {{ scoreLabel(v) }}
              </span>
            </button>
            <p v-if="rankedVolunteers.length === 0" class="px-2.5 py-1.5 text-xs text-gray-400">No volunteers signed up yet</p>
          </div>

          <!-- Real offers outrank the AI's guess, so they take the slot when
               both could show. The suggestion is still there underneath for a
               task nobody has volunteered for. -->
          <p v-if="unassigned && interested.length"
            class="mt-1 text-xs text-purple-700 bg-purple-50 rounded px-1.5 py-1">
            <span class="font-medium">{{ interested.length }} volunteered:</span>
            {{ interested.map(i => i.volunteer_name).join(', ') }}
          </p>
          <p v-else-if="task.needs_help && unassigned && topPick"
            class="mt-1 text-xs text-purple-700 bg-purple-50 rounded px-1.5 py-1">
            <span class="font-medium">AI suggestion:</span> {{ topPick.volunteer_name }} ({{ scoreLabel(topPick) }})
            <template v-if="topPick.ai_blurb"> — {{ topPick.ai_blurb }}</template>
          </p>
        </div>

        <div class="flex items-center justify-between mt-2">
          <button type="button" @click.stop="$emit('open-details')" @mousedown.stop
            class="text-xs text-purple-600 hover:text-purple-800 hover:underline">
            View details
          </button>
          <button
            type="button"
            @click.stop="$emit('toggle-needs-help', !task.needs_help)"
            @mousedown.stop
            :class="[
              'px-2 py-0.5 rounded-full text-xs font-medium transition-colors',
              task.needs_help
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
            ]"
          >Needs help</button>
        </div>
      </div>

      <button
        @click.stop="$emit('delete')"
        @mousedown.stop
        type="button"
        class="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity text-sm leading-none"
        aria-label="Delete task"
      >×</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { rankVolunteersForTask, scorePillClass, scoreLabel, matchTooltip } from '@/composables/useVolunteerMatch'

const props = defineProps({
  task: { type: Object, required: true },
  volunteers: { type: Array, default: () => [] },
  operatorDisplayName: { type: String, default: 'Operator' }
})
const emit = defineEmits(['delete', 'toggle-needs-help', 'update-title', 'open-details', 'assign-volunteer'])

const rankedVolunteers = computed(() => rankVolunteersForTask(props.volunteers, props.task))
// Freshly created tasks come back from POST /operator/tasks without the field,
// so default rather than assume the list is always present.
const interested = computed(() => props.task.interested ?? [])
const unassigned = computed(() => !props.task.assigned_volunteer_id && !props.task.assigned_to_operator)
const topPick = computed(() => rankedVolunteers.value[0] ?? null)
const selected = computed(() => {
  if (props.task.assigned_to_operator) return { isOperator: true, name: props.operatorDisplayName }
  const v = rankedVolunteers.value.find((v) => v.volunteer_id === props.task.assigned_volunteer_id)
  return v ? { ...v, isOperator: false, name: v.volunteer_name } : null
})

// null (unassign), 'operator' (self-assign), or a volunteer_id.
const currentSelection = computed(() => props.task.assigned_to_operator ? 'operator' : props.task.assigned_volunteer_id)

const open = ref(false)
const dropdownRoot = ref(null)
function choose(selection) {
  open.value = false
  if (selection !== currentSelection.value) emit('assign-volunteer', selection)
}
function onClickOutside(e) {
  if (open.value && dropdownRoot.value && !dropdownRoot.value.contains(e.target)) open.value = false
}
onMounted(() => document.addEventListener('mousedown', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('mousedown', onClickOutside))

const editing = ref(false)
const draftTitle = ref(props.task.title)
const titleInput = ref(null)

async function startEdit() {
  if (editing.value) return
  draftTitle.value = props.task.title
  editing.value = true
  await nextTick()
  titleInput.value?.focus()
}

function saveTitle() {
  if (!editing.value) return
  editing.value = false
  const trimmed = draftTitle.value.trim()
  if (trimmed && trimmed !== props.task.title) {
    emit('update-title', trimmed)
  }
}

function cancelEdit() {
  editing.value = false
  draftTitle.value = props.task.title
}
</script>
