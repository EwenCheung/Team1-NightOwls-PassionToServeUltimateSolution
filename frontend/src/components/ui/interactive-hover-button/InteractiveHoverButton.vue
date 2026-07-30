<template>
  <button
    ref="buttonRef"
    :disabled="disabled"
    :class="
      cn(
        'group relative w-auto overflow-hidden rounded-full border border-purple-700 bg-background p-2 px-6 text-center font-semibold',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        props.class,
      )
    "
  >
    <div class="flex items-center gap-2">
      <div
        :class="[
          'size-2 scale-100 rounded-lg bg-purple-700 transition-all duration-500',
          !disabled && 'group-hover:scale-[100.8]'
        ]"
      ></div>
      <span
        :class="[
          'inline-block whitespace-nowrap transition-all duration-500',
          !disabled && 'group-hover:translate-x-12 group-hover:opacity-0'
        ]"
      >
        {{ text }}
      </span>
    </div>

    <div
      :class="[
        'absolute top-0 z-10 flex size-full translate-x-12 items-center justify-center gap-2 text-primary-foreground opacity-0 transition-all duration-500',
        !disabled && 'group-hover:-translate-x-5 group-hover:opacity-100'
      ]"
    >
      <span class="whitespace-nowrap">{{ text }}</span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="lucide lucide-arrow-right"
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </svg>
    </div>
  </button>
</template>

<script setup>
import { cn } from "@/lib/utils";
import { ref } from "vue";

const props = defineProps({
  text: { type: String, required: false, default: "Button" },
  class: { type: String, required: false },
  disabled: { type: Boolean, default: false },
});

const buttonRef = ref();
</script>

<style></style>
