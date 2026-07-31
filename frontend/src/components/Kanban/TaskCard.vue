<template>
  <div
    class="relative group flex items-start gap-2 border rounded-xl p-3 bg-white shadow-sm transition-shadow duration-200 cursor-pointer"
    :class="task.needs_help ? 'border-red-300 hover:border-red-400' : 'border-gray-300 hover:border-purple-400'"
    @click="startEdit"
  >
    <div class="drag-handle mt-0.5 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing" title="Drag to move" @click.stop>
      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M7 6a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm6 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm-6 6a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm6 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm-6 6a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm6 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0z"/>
      </svg>
    </div>

    <div class="flex-1 min-w-0">
      <input
        v-if="editing"
        v-model="draftTitle"
        class="w-full text-sm border-b border-purple-400 bg-transparent focus:outline-none"
        @blur="saveTitle"
        @keydown.enter="saveTitle"
        @keydown.esc="cancelEdit"
        @click.stop
        ref="titleInput"
      />
      <p v-else class="text-sm text-gray-800 break-words">
        {{ task.title }}
      </p>

      <div class="flex items-center justify-end mt-2">
        <button
          type="button"
          @click.stop="$emit('toggle-needs-help', !task.needs_help)"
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
      type="button"
      class="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity text-sm leading-none"
      aria-label="Delete task"
    >×</button>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'

const props = defineProps({
  task: { type: Object, required: true }
})
const emit = defineEmits(['delete', 'toggle-needs-help', 'update-title'])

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
