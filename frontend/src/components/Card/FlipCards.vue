<template>
    <div :class="cn('group h-80 w-54 [perspective:1000px]', props.class)" @click="isFlipped = !isFlipped">
        <div
        :class="
            cn(
            'relative h-full transition-all duration-500 [transform-style:preserve-3d]',
            rotation[0],
            isFlipped ? rotation[1] : ''
            )
        "
        >
        <!-- Front -->
        <div
            class="absolute size-full overflow-hidden [backface-visibility:hidden]"
        >
            <img :src="img" class="size-full object-cover ">
        </div>
        <!-- Back -->
        <div
            :class="
            cn(
                'absolute h-full w-full overflow-hidden rounded-2xl bg-white p-4 text-purple-600 [backface-visibility:hidden]',
                rotation[1],
            )
            "
        >
            <div class="flex min-h-full flex-col gap-2">
            <h1 class="text-xl font-semibold text-neutral-800">{{cbd_name}}</h1>
            <p class="mt-1 border-t border-t-neutral-700 py-4 text-md font-medium leading-normal text-neutral-800">
                {{ cbd_desc }}
            </p>
            </div>
        </div>
        </div>
    </div>
</template>

<script setup>
import { cn } from "@/lib/utils";
import { computed, ref } from "vue";

const props = defineProps({
    rotate: {default: 'y'},
    class: {default: ''},
    img: {default: ''},
    cbd: {default: 'wthelly'},
    cbd_desc: {default:''},
    cbd_name: {default: 'wth'}
});
const isFlipped = ref(false);
const rotationClass = {
    x: ["group-hover:[transform:rotateX(180deg)]", "[transform:rotateX(180deg)]"],
    y: ["group-hover:[transform:rotateY(180deg)]", "[transform:rotateY(180deg)]"],
};
const rotation = computed(() => rotationClass[props.rotate]);
</script>