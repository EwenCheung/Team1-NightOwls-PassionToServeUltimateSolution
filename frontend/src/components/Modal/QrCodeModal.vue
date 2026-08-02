<template>
  <div class="flex flex-col items-center justify-center h-full p-6">
    <button
      class="absolute top-3 right-3 bg-white/20 p-2 rounded-full shadow hover:bg-white/30 z-10"
      aria-label="Hide QR code"
      @click="emit('close')"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-white">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
    
    <h3 class="text-lg font-semibold text-white mb-2">{{ title || 'Attendance QR Code' }}</h3>
    <p class="text-sm text-ink-soft mb-4">{{ name }}</p>

    <canvas ref="canvasEl" class="rounded-lg bg-white p-2"></canvas>

    <div class="text-xs text-ink-soft mt-4 break-all px-4 text-center">
      {{ valueLabel }}: <span class="font-medium text-white">{{ value || '—' }}</span>
    </div>
    
    <button
      type="button"
      class="mt-4 rounded-full bg-white text-ink px-4 py-2 text-sm font-medium hover:bg-canvas-deep"
      @click="downloadPng"
    >
      {{ buttonText || 'Download PNG' }}
    </button>
    
    <p v-if="errorMsg" class="m-2 text-sm text-coral-deep">{{ errorMsg }}</p>
  </div>
</template>


<script setup>
import { onMounted, watch, ref } from 'vue'
import QRCode from 'qrcode'

const props = defineProps({
value: { type: String, default: '' },
name: { type: String, default: '' },
title: { type: String, default: '' },
valueLabel: { type: String, default: 'App ID' }
})
const emit = defineEmits(['close','downloaded'])

const canvasEl = ref(null)
const errorMsg = ref('')
const buttonText = ref('')

async function renderQr () {
errorMsg.value = ''
try {
    const payload = String(props.value || '').trim()
    const data = payload || 'N/A'

    await QRCode.toCanvas(canvasEl.value, data, {
    width: 260,
    margin: 1,
    errorCorrectionLevel: 'M'
    })
} catch (e) {
    console.error(e)
    errorMsg.value = 'Failed to generate QR code.'
}
}

function downloadPng () {
try {
    errorMsg.value = ''
    const dataUrl = canvasEl.value?.toDataURL('image/png')
    if (!dataUrl) return
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `event-QR-${(props.value || 'id')}.png`
    document.body.appendChild(link)

    buttonText.value = 'Downloading...'
    link.click()
    document.body.removeChild(link)

    setTimeout(() => {
      buttonText.value = 'Download PNG'
      emit('downloaded')
    }, 500)
} catch (e) {
    console.error(e)
    errorMsg.value = 'Failed to download image.'
}
}

onMounted(renderQr)
watch(() => props.value, () => renderQr())
</script>