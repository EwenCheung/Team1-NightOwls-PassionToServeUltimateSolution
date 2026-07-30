<template>
    <div ref="confettiContainer" class="fixed inset-0 pointer-events-none z-[200]">
        <canvas ref="confettiCanvas" class="w-full h-full"></canvas>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import confetti from 'canvas-confetti'

const props = defineProps({
    cbd: {
        type: String,
        required: true
    }
})

const emit = defineEmits(['complete'])

const confettiCanvas = ref(null)
let myConfetti = null

const normalizeCbd = (s) =>
    (s || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

const cbdConfig = {}

const triggerEffect = () => {
    if (!myConfetti) return
    const normalized = normalizeCbd(props.cbd)
    const emojis = cbdConfig[normalized] || ['🎉', '✨', '🎊']
    
    const audio = new Audio('/sounds/partyhorn.mp3')
    audio.volume = 0.5
    audio.play().catch(err => console.log('Audio play failed:', err))
    
    const emojiShapes = emojis.map(emoji => {
        return confetti.shapeFromText({ text: emoji, scalar: 2.5 })
    })
    const defaults = {
        scalar: 2.5,
        spread: 180,
        particleCount: 50,
        origin: { y: 0.6 },
        startVelocity: 35,
        gravity: 0.8
    }
    myConfetti({
        ...defaults,
        shapes: emojiShapes
    })

    setTimeout(() => {
        emit('complete')
    }, 3500)
}
onMounted(() => {
    if (confettiCanvas.value) {
        myConfetti = confetti.create(confettiCanvas.value, {
        resize: true,
        useWorker: true
        })
        
        triggerEffect()
    }
})
onUnmounted(() => {
    if (myConfetti) {
        myConfetti.reset()
    }
})
</script>

<style scoped>
canvas {
    display: block;
}
</style>