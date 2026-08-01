<template>
  <div class="relative">
    <div class="flex flex-wrap gap-2 mb-2">
      <span v-for="(tag, i) in modelValue" :key="i"
        class="inline-flex min-h-8 items-center gap-1.5 rounded-full border-2 px-3 text-xs font-bold"
        :class="chipClass">
        {{ tag }}
        <button type="button" @click="remove(i)" class="text-base leading-none hover:text-coral-deep" :aria-label="`Remove ${tag}`">×</button>
      </span>
    </div>

    <input
      v-model="query"
      type="text"
      :placeholder="placeholder"
      class="w-full border border-line/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
      @focus="focused = true"
      @blur="focused = false"
      @keydown.enter.prevent="commit"
      @keydown.188.prevent="commit"
    />

    <ul v-if="focused && filteredOptions.length"
      class="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border border-line/15 rounded-lg shadow-lg">
      <li v-for="opt in filteredOptions" :key="opt.value"
        class="px-3 py-2 text-sm cursor-pointer hover:bg-brand-tint"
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
  // Two categories (skills / languages) live side by side on the volunteer
  // profile, so they need to read apart at a glance.
  chipColor: { type: String, default: 'lime' },
})

const CHIPS = {
  lime: 'bg-lime text-ink border-line',
  teal: 'bg-teal-tint text-teal-deep border-teal-deep/30',
  blue: 'bg-brand-tint text-brand-deep border-brand/25',
}
const emit = defineEmits(['update:modelValue'])

const chipClass = computed(() => CHIPS[props.chipColor] || CHIPS.lime)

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
