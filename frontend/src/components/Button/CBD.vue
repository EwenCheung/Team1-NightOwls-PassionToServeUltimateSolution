<template>
  <button
    type="button"
    :class="['chip-base', variantClass, active ? 'ring-2 ring-purple-400' : 'hover:ring-2 hover:ring-purple-400']"
    @click="emit('click')"
    :aria-pressed="active ? 'true' : 'false'"
  >
    <slot>{{ label }}</slot>
  </button>
</template>

<script setup>
import { computed } from 'vue'

const emit = defineEmits(['click'])  

const props = defineProps({
  label: { type: String, required: true },
  active: { type: Boolean, default: false },
})

/** normalize: lowercase, trim, strip accents */
const normalize = (s) =>
  (s || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

const map = {}

const key = computed(() => map[normalize(props.label)] || 'default')
const variantClass = computed(() => `chip-${key.value}`)
</script>