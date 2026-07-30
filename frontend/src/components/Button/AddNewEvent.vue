<template>
  <button
    @click="onClick"
    class="bg-purple-600 text-white p-3 md:px-4 md:py-2 md:rounded-lg rounded-full shadow-md md:shadow-none flex items-center justify-center md:gap-2 hover:bg-purple-700 transition"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
    </svg>
    <span class="hidden md:inline">New Event</span>
  </button>
</template>

<script setup>
const props = defineProps({
  onClick: { type: Function, required: true },
})
</script>
