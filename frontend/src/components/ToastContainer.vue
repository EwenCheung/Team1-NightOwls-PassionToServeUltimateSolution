<template>
  <div class="fixed top-16 left-1/2 transform -translate-x-1/2 z-[9999] flex flex-col gap-2 pointer-events-none">
    <transition-group name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        :class="[
          'px-4 py-2 rounded shadow-lg text-center pointer-events-auto',
          toastClasses[toast.type] || toastClasses.success
        ]"
      >
        {{ toast.text }}
      </div>
    </transition-group>
  </div>
</template>

<script setup>
import { useToast } from '@/composables/useToast';

const { toasts } = useToast();

const toastClasses = {
  success: 'bg-lime-deep text-white',
  error: 'bg-coral/20 text-coral-deep',
  info: 'bg-sun/30 text-sun-deep',
  warning: 'bg-sun/30 text-sun-deep'
};
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
