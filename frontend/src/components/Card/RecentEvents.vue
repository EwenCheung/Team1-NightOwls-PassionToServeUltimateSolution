<template>
  <li class="py-3 first:pt-0 last:pb-0 cursor-pointer hover:scale-102 duration-200" @click="goToEvent()">
    <div class="flex items-center justify-between gap-4">
      <div class="flex-1 min-w-0">
        <p class="font-medium text-neutral-900 truncate">{{ title }}</p>
        <p class="text-neutral-500 text-sm truncate">{{ subtitle }}</p>
      </div>
      <span class="text-sm text-neutral-500 whitespace-nowrap flex-shrink-0">{{ date }}</span>
    </div>
  </li>
</template>

<script setup>
import { useRouter } from 'vue-router';
const router = useRouter()

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  date: { type: String, required: true },
  id: { type: String, required: true }
})

function goToEvent(){
  router.push(`/clubevents/${props.id}`);
}

</script>