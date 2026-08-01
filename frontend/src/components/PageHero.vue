<template>
  <!-- Editorial page header. Every major page gets one so the app reads as a
       single publication rather than a stack of unrelated dashboards. The
       artwork is asymmetric and clipped by the container, which is what keeps
       it from costing much vertical space. -->
  <header class="relative isolate mb-8 overflow-hidden rounded-[2rem] border-2 border-line bg-white px-6 py-8 sm:px-10 sm:py-11">
    <!-- Abstract geometry: dotted field, orbital rings, one solid disc. Purely
         decorative, so the whole layer is hidden from assistive tech. -->
    <div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <div class="ps-dots absolute inset-0 opacity-70"></div>
      <div class="ps-orbit right-[-7rem] top-[-7rem] h-[22rem] w-[22rem]" :class="spin ? 'ps-spin-slow' : ''"></div>
      <div class="ps-orbit right-[2rem] top-[-3rem] hidden h-[13rem] w-[13rem] sm:block"></div>
      <span
        class="absolute right-10 top-8 hidden h-20 w-20 rounded-full sm:block"
        :class="accentClass"
      ></span>
      <span class="absolute bottom-[-2.5rem] left-[38%] hidden h-24 w-24 rounded-full border-2 border-line/10 md:block"></span>
    </div>

    <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div class="max-w-2xl">
        <p v-if="eyebrow" class="ps-eyebrow mb-3 text-teal-deep">
          <span class="h-1.5 w-1.5 rounded-full bg-teal-deep" aria-hidden="true"></span>
          {{ eyebrow }}
        </p>
        <h1 class="ps-display text-[clamp(2rem,6vw,3.25rem)]">
          {{ title }}
          <span v-if="highlight" class="text-brand">{{ highlight }}</span>
        </h1>
        <p v-if="lede" class="mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
          {{ lede }}
        </p>
        <slot name="meta" />
      </div>

      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-3">
        <slot name="actions" />
      </div>
    </div>

    <slot />
  </header>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  eyebrow:   { type: String, default: '' },
  title:     { type: String, required: true },
  // Rendered in brand blue immediately after `title`, for pages that want the
  // heading to break across two tones rather than reading as one flat line.
  highlight: { type: String, default: '' },
  lede:      { type: String, default: '' },
  // Accent disc tone — lets sibling pages differ without new markup.
  accent:    { type: String, default: 'lime' },
  spin:      { type: Boolean, default: true },
})

const ACCENTS = {
  lime:  'bg-lime',
  teal:  'bg-teal-tint',
  sun:   'bg-sun',
  brand: 'bg-brand-tint',
  coral: 'bg-coral',
}
const accentClass = computed(() => ACCENTS[props.accent] || ACCENTS.lime)
</script>
