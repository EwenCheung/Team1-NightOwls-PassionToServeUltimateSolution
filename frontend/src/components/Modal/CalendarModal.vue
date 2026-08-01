<template>
  <Teleport to="body">
      <div
        v-if="open"
        class="fixed inset-0 flex items-center justify-center"
        :class="zIndexClass"
        @keydown.esc.prevent.stop="handleClose"
      >
        <!-- backdrop -->
        <div
          class="absolute inset-0 bg-ink/45 backdrop-blur-sm"
          @click="closeOnBackdrop && handleClose()"
        />

        <!-- panel -->
        <div
          class="relative bg-white rounded-3xl shadow-lg w-full mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto"
          :class="sizeClass"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
        >
  
          <header v-if="title" class="px-4 sm:px-6 pt-4 sm:pt-6 flex items-start justify-between">
            <h2 class="text-2xl font-bold pr-8">{{ title }}</h2>
            <button
              class="text-ink-soft hover:text-black rounded-full p-1"
              @click="handleClose"
              aria-label="Close dialog"
              :disabled="props.disableCloseButton"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </header>

          <section class="p-4 sm:p-6">
            <slot />
          </section>

          <footer v-if="$slots.footer" class="px-4 sm:px-6 pb-4 sm:pb-6">
            <slot name="footer" />
          </footer>
        </div>
      </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },   // v-model
  title: { type: String, default: '' },
  size: { type: String, default: 'md' },           // 'sm' | 'md' | 'lg'
  closeOnBackdrop: { type: Boolean, default: true },
  closeOnEsc: { type: Boolean, default: true },
  disableCloseButton: { type: Boolean, default: false },
  zIndex: { type: String, default: 'z-51' }        // Custom z-index class
})
const emit = defineEmits(['update:modelValue', 'close'])

const open = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v),
})

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm': return 'max-w-sm'
    case 'lg': return 'max-w-lg'
    default:   return 'max-w-md md:max-w-lg lg:max-w-xl'
  }
})

const zIndexClass = computed(() => props.zIndex)

function handleClose() {
  emit('close')
  open.value = false
}

function trapEsc(e){ if (e.key === 'Escape' && props.closeOnEsc) handleClose() }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))
</script>

<style scoped>

</style>