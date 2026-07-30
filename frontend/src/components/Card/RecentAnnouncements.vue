<template>
  <li class="py-3 first:pt-0 last:pb-0 cursor-pointer hover:scale-102 duration-200" @click="goToAnnouncement()">
    <div class="flex items-start justify-between gap-4">
      <div class="flex-1 min-w-0">
        <p class="font-medium text-neutral-900 truncate">{{ title }}</p>
        <p class="text-neutral-500 text-sm line-clamp-2 truncate">{{ excerpt }}</p>
      </div>
      <span class="text-sm text-neutral-500 whitespace-nowrap flex-shrink-0">{{ date }}</span>
    </div>
  </li>
</template>

<script setup>
import { useRouter } from 'vue-router';
const router = useRouter()

defineProps({
  title: { type: String, required: true },
  date: { type: String, required: true },
  excerpt: { type: String, default: '' },
})

function goToAnnouncement(){
  router.push(`/clubannouncement`);
}
</script>
