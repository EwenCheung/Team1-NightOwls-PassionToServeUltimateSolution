<template>
  <div v-if="visible" class="fixed inset-0 flex items-center justify-center bg-ink/55 backdrop-blur-md z-[9999]" @click="onCancel">
    <div class="bg-white p-6 rounded-2xl shadow-2xl max-w-sm w-full text-center transform transition-all animate-fadeIn" @click.stop>
      <h2 class="text-xl font-bold text-ink mb-4 text-left">{{ title }}</h2>
      <p class="mb-5 text-left" v-html="message"></p>
      <div class="flex justify-end gap-3">
        <button @click="onConfirm" class="bg-coral-deep text-white px-5 py-2 rounded-full hover:bg-coral-deep shadow active:scale-95 transition-all duration-200">
          {{ confirmText }}
        </button>
        <button v-if="showCancelButton && cancelText" @click="onCancel" class="bg-line/20 px-5 py-2 rounded-full shadow hover:bg-line/30 active:scale-95 transition-all duration-200">
          {{ cancelText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  visible: { type: Boolean, required: true },
  title: { type: String, default: 'Confirm' },
  message: { type: String, required: true },
  confirmText: { type: String, default: 'Yes' },
  cancelText: { type: String, default: 'No' },
  closeOnEsc: { type: Boolean, default: true },
  showCancelButton: { type: Boolean, default: true },
})

const emit = defineEmits(['confirm', 'cancel'])


function onConfirm() {
  emit('confirm')
}

function onCancel() {
  emit('cancel')
}

function trapEsc(e) { if (e.key === 'Escape' && props.closeOnEsc) onCancel() }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))
</script>


<style scoped>
@keyframes fadeIn {
  0% { opacity: 0; transform: scale(0.95) translateY(10px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}

.animate-fadeIn {
  animation: fadeIn 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
</style>