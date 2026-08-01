<template>
  <div
    :class="['ps-card w-full overflow-hidden', containerClass]"
    style="perspective: 1000px"
  >
    <div
      ref="containerRef"
      :class="[
        'relative flex items-center justify-center transition-all duration-200 ease-linear',
        $props.class,
      ]"
      style="transform-style: preserve-3d"
      @mouseenter="handleMouseEnter"
      @mousemove="handleMouseMove"
      @mouseleave="handleMouseLeave"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { useMouseState } from "@/composables/useMouseState";
import { provide, ref } from "vue";

defineProps({
  class: String,
  containerClass: String,
});

const containerRef = ref(null);

const mouseState = useMouseState(); // Use the composable
provide("use3DCardMouseState", mouseState);

// The tilt is applied as an inline transform from JS, so the CSS
// prefers-reduced-motion block can't reach it — the check has to happen here
// or the card keeps rotating for users who asked it not to.
const reducedMotion =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

function handleMouseMove(e) {
  if (!containerRef.value || reducedMotion.matches) return;
  const { left, top, width, height } =
    containerRef.value.getBoundingClientRect();
  const x = (e.clientX - left - width / 2) / 25;
  const y = (e.clientY - top - height / 2) / 25;
  containerRef.value.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`;
}

function handleMouseEnter() {
  mouseState.setMouseEntered(true);
}

function handleMouseLeave() {
  if (!containerRef.value) return;

  mouseState.setMouseEntered(false);
  containerRef.value.style.transform = `rotateY(0deg) rotateX(0deg)`;
}
</script>
