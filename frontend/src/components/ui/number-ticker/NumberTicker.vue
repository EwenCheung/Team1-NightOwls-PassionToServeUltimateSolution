<template>
  <span
    ref="spanRef"
    :class="
      cn(
        'inline-block tabular-nums text-black dark:text-white tracking-wider',
        props.class,
      )
    "
  >
    {{ output }}
  </span>
</template>

<script setup>
import {
  TransitionPresets,
  useElementVisibility,
  useTransition,
} from "@vueuse/core";
import { cn } from "@/lib/utils";
import { ref, watch, computed, nextTick } from "vue";

const spanRef = ref();

const props = defineProps({
  value: { type: Number, required: false, default: 0 },
  direction: { type: String, required: false, default: "up" },
  duration: { type: Number, required: false, default: 1000 },
  delay: { type: Number, required: false, default: 0 },
  decimalPlaces: { type: Number, required: false, default: 2 },
  class: { type: String, required: false },
  transition: { type: null, required: false, default: "easeOutCubic" },
});

const hasBeenInView = ref(false);

const isInView = useElementVisibility(spanRef, {
  threshold: 0,
});

watch(
  isInView,
  (isVisible) => {
    if (isVisible && !hasBeenInView.value) {
      hasBeenInView.value = true;
    }
  },
  { immediate: true },
);

const transitionValue = ref(0);

let transitionOutput = useTransition(transitionValue, {
  delay: props.delay,
  duration: props.duration,
  transition: TransitionPresets[props.transition],
});

const output = computed(() => {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: props.decimalPlaces,
    maximumFractionDigits: props.decimalPlaces,
  }).format(Number(transitionOutput.value.toFixed(props.decimalPlaces)));
});

watch(
  () => props.value,
  async (newVal) => {
    transitionValue.value = 0;
    await nextTick();

    transitionOutput = useTransition(transitionValue, {
      delay: props.delay,
      duration: props.duration,
      transition: TransitionPresets[props.transition],
    });
    transitionValue.value = newVal;
  },
  { immediate: true },
);
</script>
