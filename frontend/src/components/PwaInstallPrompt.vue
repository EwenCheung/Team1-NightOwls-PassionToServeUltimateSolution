<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-[300]
             bg-white rounded-2xl shadow-xl border border-line/10 p-4 flex items-center gap-3"
    >
      <div class="h-10 w-10 rounded-xl bg-brand flex items-center justify-center flex-shrink-0">
        <svg class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
        </svg>
      </div>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-semibold text-ink">Install Passion To Serve</p>
        <p class="text-xs text-ink-soft">Add to your home screen for quick access</p>
      </div>
      <div class="flex flex-col gap-1">
        <button
          @click="install"
          class="text-xs bg-brand text-white rounded-lg px-3 py-1.5 font-medium hover:bg-brand-deep"
        >Install</button>
        <button
          @click="dismiss"
          class="text-xs text-ink-soft hover:text-ink-soft"
        >Not now</button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useAuth } from '@/composables/useAuth'

const { role } = useAuth()
const show = ref(false)
let deferredPrompt = null

function onBeforeInstallPrompt(e) {
  e.preventDefault()
  deferredPrompt = e
  // Only show for beneficiary and volunteer
  if (role.value === 'beneficiary' || role.value === 'volunteer') {
    show.value = true
  }
}

async function install() {
  if (!deferredPrompt) return
  deferredPrompt.prompt()
  await deferredPrompt.userChoice
  deferredPrompt = null
  show.value = false
}

function dismiss() {
  show.value = false
  deferredPrompt = null
}

onMounted(() => window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt))
onBeforeUnmount(() => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt))
</script>
