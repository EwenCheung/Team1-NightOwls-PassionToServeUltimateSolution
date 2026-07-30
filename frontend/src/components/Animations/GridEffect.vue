<template>
    <canvas ref="canvasRef" class="absolute inset-0 w-full h-full border-none block" style="pointer-events: auto;" />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';

const props = defineProps({
    direction: {
        type: String,
        default: 'right',
        validator: (value) => ['diagonal', 'up', 'right', 'down', 'left'].includes(value)
    },
    speed: {
        type: Number,
        default: 1
    },
    borderColor: {
        type: String,
        default: '#000000'
    },
    squareSize: {
        type: Number,
        default: 40
    },
    hoverFillColor: {
        type: String,
        default: '#9333ea'
    }
});

const canvasRef = ref(null);
const requestRef = ref(null);
const gridOffset = ref({ x: 0, y: 0 });
const mousePos = ref(null);

let ctx = null;

const resizeCanvas = () => {
    const canvas = canvasRef.value;
    if (!canvas) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
};

const drawGrid = () => {
    const canvas = canvasRef.value;
    if (!ctx || !canvas) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const offsetX = gridOffset.value.x % props.squareSize;
    const offsetY = gridOffset.value.y % props.squareSize;
    for (let x = -props.squareSize + offsetX; x < canvas.width + props.squareSize; x += props.squareSize) {
        for (let y = -props.squareSize + offsetY; y < canvas.height + props.squareSize; y += props.squareSize) {
        let isHovered = false;
        if (mousePos.value) {
            const mx = mousePos.value.x;
            const my = mousePos.value.y;
            if (mx >= x && mx < x + props.squareSize && 
                my >= y && my < y + props.squareSize) {
            isHovered = true;
            }
        }
        if (isHovered) {
            ctx.fillStyle = props.hoverFillColor;
            ctx.fillRect(x, y, props.squareSize, props.squareSize);
        }
        ctx.strokeStyle = props.borderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, props.squareSize, props.squareSize);
        }
    }
};

const updateAnimation = () => {
    const effectiveSpeed = Math.max(props.speed, 0.1);
    switch (props.direction) {
        case 'right':
        gridOffset.value.x -= effectiveSpeed;
        break;
        case 'left':
        gridOffset.value.x += effectiveSpeed;
        break;
        case 'up':
        gridOffset.value.y += effectiveSpeed;
        break;
        case 'down':
        gridOffset.value.y -= effectiveSpeed;
        break;
        case 'diagonal':
        gridOffset.value.x -= effectiveSpeed;
        gridOffset.value.y -= effectiveSpeed;
        break;
        default:
        break;
    }
    if (Math.abs(gridOffset.value.x) > props.squareSize * 2) {
        gridOffset.value.x = gridOffset.value.x % props.squareSize;
    }
    if (Math.abs(gridOffset.value.y) > props.squareSize * 2) {
        gridOffset.value.y = gridOffset.value.y % props.squareSize;
    }
    drawGrid();
    requestRef.value = requestAnimationFrame(updateAnimation);
};

const handleMouseMove = (event) => {
    const canvas = canvasRef.value;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mousePos.value = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
    };
};

const handleMouseLeave = () => {
    mousePos.value = null;
};

const initializeCanvas = () => {
    const canvas = canvasRef.value;
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeCanvas();
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('resize', resizeCanvas);
    requestRef.value = requestAnimationFrame(updateAnimation);
};

const cleanup = () => {
    const canvas = canvasRef.value;
    if (requestRef.value) {
        cancelAnimationFrame(requestRef.value);
        requestRef.value = null;
    }
    if (canvas) {
        canvas.removeEventListener('mousemove', handleMouseMove);
        canvas.removeEventListener('mouseleave', handleMouseLeave);
    }
    window.removeEventListener('resize', resizeCanvas);
};

onMounted(() => {
    initializeCanvas();
});
onUnmounted(() => {
    cleanup();
});

watch(
    [
        () => props.direction,
        () => props.speed,
        () => props.borderColor,
        () => props.hoverFillColor,
        () => props.squareSize
    ],
    () => {
        cleanup();
        initializeCanvas();
    }
);
</script>