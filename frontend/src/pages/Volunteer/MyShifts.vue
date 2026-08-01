<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-3xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold text-ink mb-1">My Shifts</h1>
      <p class="text-sm text-ink-soft mb-6">Your upcoming and pending volunteer assignments.</p>

      <div v-if="loading" class="flex justify-center py-20">
        <div class="h-8 w-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div>
      </div>

      <div v-else-if="error" class="rounded-lg bg-coral/10 border border-coral/30 p-4 text-coral-deep text-sm">{{ error }}</div>

      <div v-else-if="shifts.length === 0" class="text-center py-20 text-ink-soft">
        No upcoming shifts. <RouterLink to="/volunteer/opportunities" class="text-brand hover:underline">Browse opportunities →</RouterLink>
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="shift in shifts"
          :key="shift.assignment_id"
          class="bg-white rounded-xl shadow-sm border border-line/10 p-5 flex gap-4"
        >
          <!-- Date block -->
          <div class="flex-shrink-0 w-14 text-center bg-brand-tint rounded-lg py-2">
            <p class="text-xs text-brand font-medium uppercase">{{ monthShort(shift.start_ts) }}</p>
            <p class="text-2xl font-bold text-brand-deep leading-none">{{ dayNum(shift.start_ts) }}</p>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <h2 class="font-semibold text-ink text-sm">{{ shift.title }}</h2>
              <span :class="statusClass(shift.status)" class="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                {{ capitalize(shift.status) }}
              </span>
            </div>
            <p class="text-xs text-ink-soft mt-0.5">{{ shift.operator_name }}</p>
            <p class="text-xs text-ink-soft mt-1">
              {{ formatTime(shift.start_ts) }} – {{ formatTime(shift.end_ts) }}
              <span v-if="shift.location"> · {{ shift.location }}</span>
            </p>
            <p v-if="shift.role" class="text-xs text-brand mt-1 font-medium">Role: {{ shift.role }}</p>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import { apiClient } from '@/utils/api'

const shifts = ref([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    shifts.value = await apiClient.get('/volunteer/shifts')
  } catch (e) {
    error.value = e.message || 'Failed to load shifts.'
  } finally {
    loading.value = false
  }
})

function monthShort(ts) { return new Date(ts).toLocaleDateString('en-SG', { month: 'short' }) }
function dayNum(ts)      { return new Date(ts).getDate() }
function formatTime(ts)  { return new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' }) }
function capitalize(s)   { return s ? s[0].toUpperCase() + s.slice(1) : '' }

function statusClass(status) {
  return {
    pending:   'bg-sun/30 text-sun-deep',
    confirmed: 'bg-lime-tint text-lime-deep',
    completed: 'bg-brand-tint text-brand',
    cancelled: 'bg-coral/20 text-coral-deep',
  }[status] ?? 'bg-canvas-deep text-ink-soft'
}
</script>
