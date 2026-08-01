<template>
  <button
    @click="onClick"
    class="ps-btn ps-btn-primary !w-14 !px-0 md:!w-auto md:!px-5"
  >
    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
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
