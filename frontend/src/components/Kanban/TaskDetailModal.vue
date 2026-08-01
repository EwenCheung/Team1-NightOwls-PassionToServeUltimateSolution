<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" @click.self="$emit('close')">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-6">
      <div class="flex items-start justify-between gap-3 mb-4">
        <input
          v-model="draft.title"
          @keydown.enter="saveChanges"
          class="flex-1 text-lg font-semibold text-gray-900 border-b border-transparent hover:border-gray-300 focus:border-purple-400 focus:outline-none bg-transparent"
        />
        <button type="button" @click="$emit('close')" class="text-gray-400 hover:text-gray-600 text-xl leading-none" aria-label="Close">×</button>
      </div>

      <div class="space-y-4 text-sm">
        <div>
          <label class="block text-xs font-medium text-gray-500 mb-1">Description</label>
          <textarea
            v-model="draft.description"
            rows="3"
            placeholder="Add more detail…"
            class="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-purple-400 resize-y"
          ></textarea>
          <div class="flex items-center justify-end gap-2 mt-1.5">
            <span v-if="saveError" class="text-xs text-red-500 mr-auto">{{ saveError }}</span>
            <span v-else-if="justSaved" class="text-xs text-green-600 mr-auto flex items-center gap-1">
              <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" /></svg>
              Saved
            </span>
            <button type="button" @click="saveChanges" :disabled="!dirty || saving"
              class="text-xs px-3 py-1 rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed">
              {{ saving ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </div>

        <div class="relative" ref="dropdownRoot">
          <label class="flex items-center gap-1 text-xs font-medium text-gray-500 mb-1">
            In charge
            <span class="cursor-help text-gray-400" title="Match % compares this volunteer's skills, languages, and availability against what the event needs (set on the event form). Hover a score for the breakdown.">ⓘ</span>
          </label>

          <button
            type="button"
            @click="open = !open"
            class="w-full flex items-center justify-between gap-2 border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white hover:border-purple-400 focus:outline-none focus:border-purple-400 transition-colors"
          >
            <span class="flex items-center gap-2 min-w-0">
              <span class="truncate" :class="selected ? 'text-gray-800' : 'text-gray-400'">
                {{ selected ? selected.name : 'Unassigned' }}
              </span>
              <span v-if="selected?.isOperator" class="shrink-0 text-xs font-semibold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">Staff</span>
              <span v-else-if="selected" :class="scorePillClass(selected)" :title="matchTooltip(selected)" class="shrink-0 text-xs font-semibold px-1.5 py-0.5 rounded-full">
                {{ scoreLabel(selected) }}
              </span>
            </span>
            <svg class="w-4 h-4 text-gray-400 shrink-0" :class="open ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clip-rule="evenodd" />
            </svg>
          </button>

          <div v-if="open" class="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden max-h-56 overflow-y-auto">
            <button type="button" @click="choose(null)" class="w-full text-left px-2.5 py-1.5 text-xs text-gray-500 hover:bg-gray-50">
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
              <span class="flex items-center gap-1 shrink-0">
                <span v-if="assignmentCounts[v.volunteer_id]" class="text-[10px] text-gray-400">
                  {{ assignmentCounts[v.volunteer_id] }} other task{{ assignmentCounts[v.volunteer_id] > 1 ? 's' : '' }}
                </span>
                <span :class="scorePillClass(v)" :title="matchTooltip(v)" class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                  {{ scoreLabel(v) }}
                </span>
              </span>
            </button>
            <p v-if="rankedVolunteers.length === 0" class="px-2.5 py-1.5 text-xs text-gray-400">No volunteers signed up yet</p>
          </div>

          <p v-if="task.needs_help && unassigned && !interested.length && topPick"
            class="mt-2 text-xs text-purple-700 bg-purple-50 rounded px-2 py-1.5">
            <span class="font-medium">AI suggestion:</span> {{ topPick.volunteer_name }} ({{ scoreLabel(topPick) }})
            <template v-if="topPick.ai_blurb"> — {{ topPick.ai_blurb }}</template>
          </p>
        </div>

        <!-- The operator's half of the interest flow: volunteers put their name
             down, this is where one of them gets picked. Kept visible after
             assignment too, so the shortlist is still there if the choice gets
             changed — the alternative is asking again over WhatsApp, which is
             the coordination cost this board exists to remove. -->
        <div v-if="interested.length" class="pt-2 border-t border-gray-100">
          <p class="text-xs font-medium text-gray-500 mb-1.5">
            Volunteered for this task ({{ interested.length }})
          </p>
          <ul class="space-y-1">
            <li v-for="v in interestedRanked" :key="v.volunteer_id"
              class="flex items-center justify-between gap-2 text-xs rounded-lg border border-gray-200 px-2.5 py-1.5"
              :class="v.volunteer_id === task.assigned_volunteer_id ? 'bg-purple-50 border-purple-200' : ''">
              <span class="flex items-center gap-1.5 min-w-0">
                <span class="truncate text-gray-800">{{ v.volunteer_name }}</span>
                <span v-if="v.match_score != null" :class="scorePillClass(v)" :title="matchTooltip(v)"
                  class="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                  {{ scoreLabel(v) }}
                </span>
              </span>
              <span v-if="v.volunteer_id === task.assigned_volunteer_id" class="shrink-0 text-[10px] font-semibold text-purple-700">
                Assigned
              </span>
              <button v-else type="button" @click="choose(v.volunteer_id)"
                class="shrink-0 text-[11px] px-2 py-0.5 rounded-md bg-purple-600 text-white hover:bg-purple-700">
                Assign
              </button>
            </li>
          </ul>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-gray-100">
          <span class="text-xs text-gray-500">Needs help finding someone?</span>
          <button
            type="button"
            @click="$emit('toggle-needs-help', !task.needs_help)"
            :class="[
              'px-2.5 py-1 rounded-full text-xs font-medium transition-colors',
              task.needs_help ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            ]"
          >{{ task.needs_help ? 'Needs help' : 'Mark as needs help' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'
import { rankVolunteersForTask, scorePillClass, scoreLabel, matchTooltip } from '@/composables/useVolunteerMatch'

const { showSuccess } = useToast()

const props = defineProps({
  task: { type: Object, required: true },
  volunteers: { type: Array, default: () => [] },
  assignmentCounts: { type: Object, default: () => ({}) },
  operatorDisplayName: { type: String, default: 'Operator' }
})
const emit = defineEmits(['close', 'toggle-needs-help', 'assign-volunteer'])

const draft = reactive({ title: props.task.title, description: props.task.description || '' })
watch(() => props.task, (t) => {
  draft.title = t.title
  draft.description = t.description || ''
})

const saving = ref(false)
const saveError = ref('')
const justSaved = ref(false)
let justSavedTimeout = null
const dirty = computed(() =>
  draft.title.trim() !== props.task.title || draft.description.trim() !== (props.task.description || '')
)

async function saveChanges() {
  if (!dirty.value || saving.value) return
  const title = draft.title.trim()
  if (!title) { saveError.value = 'Title cannot be empty'; return }
  const description = draft.description.trim() || null
  saving.value = true
  saveError.value = ''
  try {
    await apiClient.patch(`/operator/tasks/${props.task.task_id}`, { title, description })
    props.task.title = title
    props.task.description = description
    showSuccess('Task saved')
    justSaved.value = true
    clearTimeout(justSavedTimeout)
    justSavedTimeout = setTimeout(() => { justSaved.value = false }, 2000)
  } catch (e) {
    console.error('Failed to save task:', e)
    saveError.value = e.message || 'Failed to save'
  } finally {
    saving.value = false
  }
}

const rankedVolunteers = computed(() => rankVolunteersForTask(props.volunteers, props.task))
const topPick = computed(() => rankedVolunteers.value[0] ?? null)
const interested = computed(() => props.task.interested ?? [])
const unassigned = computed(() => !props.task.assigned_volunteer_id && !props.task.assigned_to_operator)

// Reuses the ranked list so the shortlist carries the same scores and ordering
// as the picker above it. Falls back to the raw interest row for a volunteer
// who has since left the event and so isn't in `volunteers` any more.
const interestedRanked = computed(() =>
  interested.value.map(
    (i) => rankedVolunteers.value.find((v) => v.volunteer_id === i.volunteer_id) ?? { ...i, match_score: null }
  )
)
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
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onClickOutside)
  clearTimeout(justSavedTimeout)
})
</script>
