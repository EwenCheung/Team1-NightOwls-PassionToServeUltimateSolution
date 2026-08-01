<template>
    <button
        @click="onClick"
        class="hover:bg-coral/10 p-1 rounded transition-colors"
        title="Delete announcement"
    >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#C43A18" stroke-width="2" class="hover:stroke-coral-deep transition-colors">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
        </svg>
    </button>
</template>
<script setup>
const props = defineProps({
  onClick: { type: Function, required: true },
})
</script>