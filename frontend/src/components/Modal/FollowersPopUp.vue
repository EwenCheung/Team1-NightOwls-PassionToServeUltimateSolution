<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-52 flex items-end md:items-center justify-center"
      role="dialog"
      :aria-labelledby="titleId"
      aria-modal="true"
      @click="close"
    >
    <!-- modal -->
    <div class="relative w-full md:w-[720px] max-h-[92dvh] md:max-h-[85vh]" @click.stop>
      <div class="bg-white rounded-t-2xl md:rounded-2xl shadow-xl flex flex-col min-h-0 max-h-[92dvh] md:max-h-[85vh] overflow-hidden" >
        <!-- header -->
        <div class="px-4 py-3 md:px-4 border-b border-neutral-200 flex items-center gap-2 shrink-0">
          <h3 :id="titleId" class="text-base md:text-lg font-semibold flex-1 truncate">
            {{ title }}
          </h3>
          <button class="p-2 -mr-2" @click="close" aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 md:w-6 md:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <!-- body -->
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain" style="-webkit-overflow-scrolling: touch; touch-action: pan-y;">
          <div class="px-4 pt-3 pb-4">
            <!-- search -->
            <label class="block mb-3">
              <span class="sr-only">Search</span>
              <div class="relative">
                <input v-model="localQuery" type="search" placeholder="Search followed accounts…" 
                class="w-full rounded-lg border border-neutral-300 px-3 py-2 pr-9 hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200"
                  @input="$emit('search', localQuery)"
                />
                <svg xmlns="http://www.w3.org/2000/svg" class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/>
                </svg>
              </div>
            </label>

              <!-- loading -->
              <div v-if="loading" class="space-y-3">
                <div v-for="i in 6" :key="i" class="flex items-center gap-3 animate-pulse">
                  <div class="h-10 w-10 rounded-full bg-neutral-100"></div>
                  <div class="flex-1">
                    <div class="h-3 w-1/2 rounded bg-neutral-100"></div>
                    <div class="h-3 w-1/3 rounded bg-neutral-100 mt-1"></div>
                  </div>
                  <div class="h-8 w-24 rounded-lg bg-neutral-100"></div>
                </div>
              </div>

              <!-- empty -->
              <div v-else-if="!filteredItems.length" class="text-center text-neutral-500 py-10">
                You’re not following anyone yet.
              </div>

              <!-- list -->
              <ul v-else class="divide-y divide-neutral-200">
                <li v-for="club in filteredItems" :key="club.operator_id" class="py-3 flex items-center gap-3">
                  <img
                    :src="club.picture || defaultAvatar"
                    @error="handleAvatarError"
                    alt=""
                    class="h-10 w-10 rounded-full object-cover bg-neutral-100"
                  />
                  <div class="min-w-0 flex-1">
                    <p class="font-medium text-neutral-900 truncate">{{ club.name }}</p>
                    <p v-if="club.email" class="text-sm text-neutral-500 truncate">{{ club.email }}</p>
                  </div>
                  <button
                    class="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
                    @click="$emit('unfollow', club)"
                  >
                    Unfollow
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import defaultAvatar from '@/assets/profile_picture.png'
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title:      { type: String,  default: 'Following' },
  items:      { type: Array,   default: () => [] },
  loading:    { type: Boolean, default: false },
  query:      { type: String,  default: '' },
  closeOnEsc: { type: Boolean, default: true }
})
const emit = defineEmits(['update:modelValue', 'search', 'unfollow'])
const titleId = `followers-pop-title-${Math.random().toString(36).slice(2, 8)}`
const localQuery = ref(props.query)
watch(() => props.query, (v) => { if (v !== localQuery.value) localQuery.value = v })
const filteredItems = computed(() => {
  const q = (localQuery.value || '').trim().toLowerCase()
  if (!q) return props.items
  return props.items.filter(c => {
    const s = [c.name, c.email].filter(Boolean).join(' ').toLowerCase()
    return s.includes(q)
  })
})
function close() { emit('update:modelValue', false) }
function onEsc(e) { if (e.key === 'Escape' && props.closeOnEsc) close() }
function handleAvatarError(event) {
  event.target.src = defaultAvatar
}
onMounted(() => document.addEventListener('keydown', onEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', onEsc))
</script>
