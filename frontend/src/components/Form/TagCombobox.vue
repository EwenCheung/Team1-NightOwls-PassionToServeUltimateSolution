<template>
  <div class="relative">
    <div class="flex flex-wrap gap-2 mb-2">
      <span v-for="(tag, i) in modelValue" :key="i"
        class="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
        :class="chipColor === 'blue' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'">
        {{ tag }}
        <button type="button" @click="remove(i)" class="hover:text-red-500">×</button>
      </span>
    </div>

    <input
      v-model="query"
      type="text"
      :placeholder="placeholder"
      class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
      @focus="focused = true"
      @blur="focused = false"
      @keydown.enter.prevent="commit"
      @keydown.188.prevent="commit"
    />

    <ul v-if="focused && filteredOptions.length"
      class="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
      <li v-for="opt in filteredOptions" :key="opt.value"
        class="px-3 py-2 text-sm cursor-pointer hover:bg-purple-50"
        @mousedown.prevent="add(opt.value)">
        {{ opt.label }}
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  modelValue: { type: Array, required: true },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
  chipColor: { type: String, default: 'purple' },
})
const emit = defineEmits(['update:modelValue'])

const query = ref('')
const focused = ref(false)

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.options.filter(
    (opt) =>
      !props.modelValue.includes(opt.value) &&
      (!q || opt.label.toLowerCase().includes(q))
  )
})

function add(value) {
  if (!props.modelValue.includes(value)) {
    emit('update:modelValue', [...props.modelValue, value])
  }
  query.value = ''
}

function remove(index) {
  emit('update:modelValue', props.modelValue.filter((_, i) => i !== index))
}

function commit() {
  const typed = query.value.trim().replace(/,$/, '')
  if (!typed) return
  const match = props.options.find((opt) => opt.label.toLowerCase() === typed.toLowerCase())
  add(match ? match.value : typed)
}
</script>
