<template>
  <div class="relative border border-neutral-200 bg-purple-100 p-0 shadow-sm overflow-hidden">
    <!-- Subtle grey scrim while the event is still recruiting-only -->
    <div
      class="pointer-events-none absolute inset-0 bg-neutral-900 transition-opacity duration-700 ease-in-out"
      :class="event.is_published ? 'opacity-0' : 'opacity-[0.08]'"
    ></div>

    <header class="px-6 pt-5 pb-3">
      <span class="inline-flex items-center gap-2 text-xs font-medium text-neutral-700">
        <span
          class="h-2.5 w-2.5 rounded-full transition-colors duration-700 ease-in-out"
          :class="event.is_published ? 'bg-green-500' : 'bg-amber-400'"
        ></span>
        {{ event.is_published ? 'Published' : 'Recruiting' }}
      </span>
    </header>
    <div class="px-6 pb-6">
      <div class="rounded-xl border border-neutral-200 bg-neutral-50/60">
        <div class="flex flex-col md:flex-row">
          <!-- left: info -->
          <div class="flex-1 p-5">
            <h3 class="font-semibold text-neutral-900 break-words overflow-y-hidden">{{ event.title }}</h3>
            <ul class="mt-3 space-y-1.5 text-sm text-neutral-700">
              <li class="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
                     stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-neutral-500">
                  <path
                    d="M6.75 3v2.25M17.25 3v2.25M3 8.25h18M4.5 21h15A1.5 1.5 0 0021 19.5v-11.25A1.5 1.5 0 0019.5 6.75H4.5A1.5 1.5 0 003 8.25v11.25A1.5 1.5 0 004.5 21z"/>
                </svg>
                <span>{{ dateRange(event.start_ts, event.end_ts) }}</span>
              </li>
              <li class="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-neutral-500">
                  <path d="M12 6v6l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <span>{{ timeRange(event.start_ts, event.end_ts) }}</span>
              </li>
              <li class="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 text-neutral-500">
                  <path d="M19.5 10.5c0 7.5-7.5 10.5-7.5 10.5S4.5 18 4.5 10.5a7.5 7.5 0 1 1 15 0z"/>
                  <circle cx="12" cy="10.5" r="2.25"></circle>
                </svg>
                <span class="break-words overflow-y-hidden">{{ event.location }}</span>
              </li>
            </ul>
          </div>

          <!-- right: stats -->
          <div :class="['border-t md:border-t-0 md:border-l border-neutral-200', event.present !== undefined ? 'grid grid-cols-3 md:w-96' : 'grid grid-cols-2 md:w-64']">
            <div class="p-5 flex flex-col items-center justify-center">
                <div class="text-5xl font-semibold leading-none"><NumberTicker :value="event.num_signups" :decimalPlaces="0" direction="up"/></div>
                <div class="text-sm text-neutral-600 mt-1 whitespace-nowrap">Sign Ups</div>
            </div>
            <div class="p-5 flex flex-col items-center justify-center border-l border-neutral-200">
                <div class="text-5xl font-semibold leading-none"><NumberTicker :value="event.num_favourites" :decimalPlaces="0" direction="up"/></div>
                <div class="text-sm text-neutral-600 mt-1">Favourited</div>
            </div>
            <div v-if="event.present !== undefined" class="p-5 flex flex-col items-center justify-center border-l border-neutral-200">
                <div class="text-5xl font-semibold leading-none">{{ event.present }}</div>
                <div class="text-sm text-neutral-600 mt-1">Present</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import NumberTicker from '../ui/number-ticker/NumberTicker.vue';

const props = defineProps({
  event: {
    type: Object,
    required: true
  }
})

const dateRange = (s, e) => {
  if (!s || !e) return 'N/A'
  // Keep Z to properly convert UTC to local time
  const sd = new Date(s)
  const ed = new Date(e)

  return `${sd.toLocaleDateString('en-GB')} - ${ed.toLocaleDateString('en-GB')}`
}

const timeRange = (s, e) => {
  if (!s || !e) return 'N/A'
  // Keep Z to properly convert UTC to local time
  const sd = new Date(s)
  const ed = new Date(e)

  return `${sd.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} - ${ed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`
}
</script>
