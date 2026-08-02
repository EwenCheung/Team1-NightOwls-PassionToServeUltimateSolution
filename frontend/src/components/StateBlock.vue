<template>
  <!-- One surface for the four states every list/detail screen needs. Pages
       previously hand-rolled a bare "No results" <p> each; routing them
       through here means an empty screen never looks like a broken one. -->
  <div
    class="ps-panel flex flex-col items-center gap-4 px-6 py-14 text-center"
    :role="variant === 'error' ? 'alert' : 'status'"
    :aria-busy="variant === 'loading' ? 'true' : undefined"
  >
    <!-- Icon is backed by a text label in every case, so the state is never
         communicated by the glyph or its colour alone. -->
    <span
      class="grid h-16 w-16 place-items-center rounded-full border-2 border-line"
      :class="tone.chip"
      aria-hidden="true"
    >
      <svg v-if="variant === 'loading'" class="h-7 w-7 animate-spin text-brand" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" class="opacity-20" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      </svg>
      <svg v-else-if="variant === 'error'" class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
        <path d="M12 8v5M12 17h.01" />
        <circle cx="12" cy="12" r="9" stroke-width="2" />
      </svg>
      <svg v-else-if="variant === 'success'" class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 6L9 17l-5-5" />
      </svg>
      <svg v-else class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
      </svg>
    </span>

    <div class="max-w-md">
      <p class="ps-eyebrow mb-2 justify-center" :class="tone.label">{{ tone.kicker }}</p>
      <h2 class="ps-display text-2xl">{{ title }}</h2>
      <p v-if="description" class="mt-2 text-sm leading-relaxed text-ink-soft">{{ description }}</p>
    </div>

    <div v-if="$slots.default" class="mt-1 flex flex-wrap items-center justify-center gap-3">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  variant:     { type: String, default: 'empty' }, // empty | loading | error | success
  title:       { type: String, required: true },
  description: { type: String, default: '' },
})

const TONES = {
  loading: { chip: 'bg-brand-tint text-brand',      label: 'text-brand',      kicker: 'Loading' },
  error:   { chip: 'bg-coral text-ink',             label: 'text-coral-deep', kicker: 'Something went wrong' },
  success: { chip: 'bg-lime text-ink',              label: 'text-lime-deep',  kicker: 'Done' },
  empty:   { chip: 'bg-canvas-deep text-teal-deep', label: 'text-teal-deep',  kicker: 'Nothing here — yet' },
}
const tone = computed(() => TONES[props.variant] || TONES.empty)
</script>
