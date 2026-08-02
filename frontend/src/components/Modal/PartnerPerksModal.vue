<template>
  <div
    v-if="visible"
    class="fixed inset-0 flex items-end sm:items-center justify-center bg-ink/55 backdrop-blur-md z-[9999] p-0 sm:p-4"
    @click="emit('close')"
  >
    <div
      class="bg-white w-full sm:max-w-2xl sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[90vh] flex flex-col animate-fadeIn"
      @click.stop
    >
      <!-- Header -->
      <div class="flex-shrink-0 border-b border-line/15 px-5 py-4 flex items-start gap-3">
        <div class="flex-1 min-w-0">
          <p class="ps-eyebrow text-brand">Volunteer perks</p>
          <h2 class="text-xl font-bold text-ink leading-tight">Our partner shops</h2>
          <p class="text-xs text-ink-soft mt-1 leading-relaxed">
            These are standing discounts, not one-time vouchers — once your service hours unlock a
            store it stays unlocked, and you can use the discount as often as you like.
            Show your volunteer profile at the counter.
          </p>
        </div>
        <button
          @click="emit('close')"
          class="text-ink-soft hover:text-ink text-2xl leading-none px-1"
          aria-label="Close"
        >&times;</button>
      </div>

      <!-- Progress strip -->
      <div class="flex-shrink-0 px-5 py-3 bg-brand-tint border-b border-brand/10">
        <div class="flex justify-between text-xs mb-1.5">
          <span class="font-semibold text-brand-deep">
            {{ progress.unlocked.length }} of {{ progress.total }} shops unlocked
          </span>
          <span class="text-ink-soft">{{ totalHours }} hrs served</span>
        </div>
        <div class="w-full bg-white/70 rounded-full h-2">
          <div
            class="bg-brand h-2 rounded-full transition-all duration-500"
            :style="{ width: `${(progress.unlocked.length / progress.total) * 100}%` }"
          ></div>
        </div>
        <p v-if="progress.next" class="text-xs text-ink-soft mt-1.5">
          {{ progress.next.remaining }} more hours unlocks
          {{ progress.next.count }} more {{ progress.next.count === 1 ? 'shop' : 'shops' }}.
        </p>
        <p v-else class="text-xs text-brand-deep font-medium mt-1.5">
          Every partner shop unlocked — thank you for the hours you've given. 🎉
        </p>
      </div>

      <!-- One flat list: what you already have, then what's next -->
      <ol class="flex-1 overflow-y-auto px-5 py-4 space-y-2">
        <li
          v-for="(store, i) in progress.stores"
          :key="store.name"
          class="rounded-xl border p-3 flex items-center gap-3"
          :class="store.unlocked
            ? 'bg-white border-brand/15 shadow-sm'
            : 'bg-canvas-deep/60 border-line/15'"
        >
          <span class="w-5 flex-shrink-0 text-xs font-semibold text-ink-soft tabular-nums">{{ i + 1 }}.</span>

          <div
            class="h-10 w-10 flex-shrink-0 rounded-full flex items-center justify-center text-lg"
            :class="store.unlocked ? 'bg-brand-tint' : 'bg-canvas-deep grayscale opacity-50'"
          >{{ store.icon }}</div>

          <div class="flex-1 min-w-0">
            <p
              class="text-sm font-semibold leading-snug"
              :class="store.unlocked ? 'text-ink' : 'text-ink-soft'"
            >{{ store.name }}</p>
            <p v-if="store.unlocked" class="text-xs leading-snug">
              <span class="font-semibold text-brand">{{ store.perk }}</span>
              <span class="text-ink-soft"> — yours from the {{ store.hours }}-hour milestone, for life</span>
            </p>
            <p v-else class="text-xs text-ink-soft leading-snug">
              Unlock <span class="font-semibold">{{ store.perk }}</span>
              at the {{ store.hours }}-hour milestone — {{ store.remaining }} hours to go
            </p>
          </div>

          <span
            class="text-xs font-semibold flex-shrink-0"
            :class="store.unlocked ? 'text-brand' : 'text-ink-soft'"
          >{{ store.unlocked ? '✓ You have this' : `🔒 ${store.hours} hrs` }}</span>
        </li>
      </ol>

      <!-- Footer -->
      <div class="flex-shrink-0 border-t border-line/15 px-5 py-3">
        <p class="text-xs text-ink-soft">
          Partner offers are arranged by Passion to Serve and may change. Terms are set by each shop.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { partnerProgress } from '@/data/partnerStores'

const props = defineProps({
  visible:    { type: Boolean, required: true },
  totalHours: { type: Number, default: 0 },
})
const emit = defineEmits(['close'])

const progress = computed(() => partnerProgress(props.totalHours))

function onEsc(e) { if (e.key === 'Escape') emit('close') }
onMounted(() => document.addEventListener('keydown', onEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', onEsc))
</script>

<style scoped>
@keyframes fadeIn {
  0%   { opacity: 0; transform: scale(0.97) translateY(10px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
.animate-fadeIn { animation: fadeIn 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards; }
</style>
