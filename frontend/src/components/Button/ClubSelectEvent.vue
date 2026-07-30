<template>
  <div class="flex justify-between items-center mb-4 relative">
    <select
      v-model="selectedEventId"
      @change="onChange"
      class="border border-gray-300 rounded-md py-3 pl-3 pr-12 md:text-lg text-base truncate overflow-hidden whitespace-nowrap
      w-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200 appearance-none"
    >
      <option disabled value="">Select an event</option>
      <option v-for="event in filteredEvents" :key="event.id" :value="event.id">
        {{ event.title }}
      </option>
    </select>
    <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 pt-1">
      <svg class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
      </svg>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue'
import { useEventStore } from '@/stores/useEventStore'

const props = defineProps({
  onlyWithSignups: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:selected'])
const store = useEventStore()
const selectedEventId = ref('')

// Filter events based on props
const filteredEvents = computed(() => {
  if (!props.onlyWithSignups) {
    return store.allEvents
  }

  const now = new Date()

  // Only show events that have signups AND haven't ended yet
  return store.allEvents.filter(event => {
    // Check if event has signups
    if (event.num_signups <= 0) return false

    // Check if event has ended
    if (event.end_ts) {
      const endTime = new Date(event.end_ts)
      if (endTime < now) return false
    }

    return true
  })
})

onMounted(async () => {
  await store.loadAllEvents()
  if (!store.selectedEvent && filteredEvents.value.length > 0) {
    selectedEventId.value = filteredEvents.value[0].id
  }
  onChange()
})

const onChange = () => {
  const id = Number(selectedEventId.value)
  const selected = store.allEvents.find(e => e.id === id)
  store.setEvent(selected)
  emit('update:selected', selected)
}

watch(
  () => store.selectedEvent,
  (newVal) => {
    selectedEventId.value = newVal?.id ?? ''
  },
  { immediate: true }
)
</script>
