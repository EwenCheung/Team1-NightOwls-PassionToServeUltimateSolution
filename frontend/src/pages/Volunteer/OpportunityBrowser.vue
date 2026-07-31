<template>
  <div class="min-h-screen bg-gray-50">
    <Header />
    <main class="max-w-5xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold text-gray-900 mb-1">Volunteer Opportunities</h1>
      <p class="text-sm text-gray-500 mb-6">Find events looking for volunteers and sign up.</p>

      <!-- Profile incomplete banner -->
      <div v-if="profileIncomplete" class="mb-6 rounded-lg bg-yellow-50 border border-yellow-200 p-4 flex items-start gap-3">
        <span class="text-yellow-500 text-lg mt-0.5">⚠</span>
        <div>
          <p class="text-sm font-medium text-yellow-800">Complete your profile to see your match score</p>
          <p class="text-xs text-yellow-700 mt-0.5">
            Add your skills and languages in
            <a href="/volunteer/profile" class="underline">your profile</a>
            so we can show how well each opportunity fits you.
          </p>
        </div>
      </div>

      <!-- Controls -->
      <div class="flex flex-wrap items-center gap-3 mb-6">
        <input
          v-model="search"
          type="text"
          placeholder="Search by title or location…"
          class="flex-1 min-w-[200px] max-w-md border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button
          v-if="!profileIncomplete"
          @click="sortByMatch = !sortByMatch"
          :class="sortByMatch
            ? 'bg-purple-600 text-white border-purple-600'
            : 'bg-white text-gray-600 border-gray-300'"
          class="border rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        >
          {{ sortByMatch ? '✓ Sorted by match' : 'Sort by match' }}
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="flex flex-col items-center py-20 gap-3">
        <div class="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-sm text-gray-400">Finding your best matches…</p>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-red-700 text-sm">
        {{ error }}
      </div>

      <!-- Empty -->
      <div v-else-if="filtered.length === 0" class="text-center py-20 text-gray-400">
        No opportunities found.
      </div>

      <!-- Grid -->
      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="ev in filtered"
          :key="ev.event_id"
          class="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col"
        >
          <img v-if="ev.poster" :src="ev.poster" class="h-36 w-full object-cover" />
          <div class="p-4 flex flex-col flex-1">
            <!-- Match badge -->
            <div v-if="ev.match_score !== null && ev.match_score !== undefined" class="mb-2">
              <div class="relative inline-block group">
                <span
                  :class="scoreBadgeClass(ev.match_score)"
                  class="text-xs font-semibold px-2 py-0.5 rounded-full cursor-default"
                >
                  {{ ev.match_score }}% match
                </span>
                <!-- Tooltip -->
                <div
                  v-if="ev.match_reason"
                  class="absolute left-0 top-6 z-10 hidden group-hover:block w-56 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg"
                >
                  <span class="text-gray-300 text-[10px] block mb-0.5">AI · Why this matches you</span>
                  {{ ev.match_reason }}
                </div>
              </div>
            </div>

            <p class="text-xs text-purple-600 font-medium mb-1">{{ ev.operator_name }}</p>
            <h2 class="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">{{ ev.title }}</h2>
            <p class="text-xs text-gray-500 mb-1">
              {{ formatDate(ev.start_ts) }}
              <span v-if="ev.location"> · {{ ev.location }}</span>
            </p>
            <p class="text-xs text-gray-400 mb-3">
              {{ ev.num_volunteers }} / {{ ev.max_volunteers }} volunteers filled
            </p>
            <div class="mt-auto">
              <!-- Already signed up -->
              <div v-if="ev.my_status" class="flex items-center gap-2">
                <span :class="statusClass(ev.my_status)" class="text-xs px-2 py-0.5 rounded-full font-medium">
                  {{ capitalize(ev.my_status) }}
                </span>
                <button
                  v-if="ev.my_status === 'pending' || ev.my_status === 'confirmed'"
                  @click="withdraw(ev)"
                  :disabled="acting === ev.event_id"
                  class="text-xs text-red-500 hover:underline disabled:opacity-50"
                >Withdraw</button>
              </div>
              <!-- Can sign up -->
              <button
                v-else-if="ev.num_volunteers < ev.max_volunteers"
                @click="signUp(ev)"
                :disabled="acting === ev.event_id"
                class="w-full rounded-lg bg-purple-600 text-white text-sm py-2 font-medium hover:bg-purple-700 disabled:opacity-50"
              >
                {{ acting === ev.event_id ? 'Signing up…' : 'Sign Up' }}
              </button>
              <!-- Full -->
              <span v-else class="text-xs text-gray-400">Fully booked</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import { apiClient } from '@/utils/api'

const opportunities = ref([])
const profileIncomplete = ref(false)
const loading = ref(true)
const error = ref('')
const search = ref('')
const sortByMatch = ref(false)
const acting = ref(null)

const filtered = computed(() => {
  let list = opportunities.value
  const q = search.value.trim().toLowerCase()
  if (q) {
    list = list.filter(ev =>
      ev.title?.toLowerCase().includes(q) || ev.location?.toLowerCase().includes(q)
    )
  }
  if (sortByMatch.value) {
    list = [...list].sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1))
  }
  return list
})

onMounted(async () => {
  try {
    const res = await apiClient.get('/volunteer/match')
    profileIncomplete.value = res.profileIncomplete
    opportunities.value = res.events
    if (!res.profileIncomplete) {
      sortByMatch.value = true
    }
  } catch (e) {
    error.value = e.message || 'Failed to load opportunities.'
  } finally {
    loading.value = false
  }
})

async function signUp(ev) {
  acting.value = ev.event_id
  try {
    const assignment = await apiClient.post(`/volunteer/opportunities/${ev.event_id}/signup`, {})
    ev.my_status = assignment.status
    ev.my_assignment_id = assignment.assignment_id
    ev.num_volunteers++
  } catch (e) {
    alert(e.message || 'Failed to sign up.')
  } finally {
    acting.value = null
  }
}

async function withdraw(ev) {
  acting.value = ev.event_id
  try {
    await apiClient.delete(`/volunteer/opportunities/${ev.event_id}/signup`)
    ev.my_status = null
    ev.my_assignment_id = null
    ev.num_volunteers = Math.max(0, ev.num_volunteers - 1)
  } catch (e) {
    alert(e.message || 'Failed to withdraw.')
  } finally {
    acting.value = null
  }
}

function scoreBadgeClass(score) {
  if (score >= 75) return 'bg-green-100 text-green-700'
  if (score >= 45) return 'bg-yellow-100 text-yellow-700'
  return 'bg-gray-100 text-gray-500'
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : '' }

function statusClass(status) {
  return {
    pending:   'bg-yellow-100 text-yellow-700',
    confirmed: 'bg-green-100 text-green-700',
    completed: 'bg-blue-100 text-blue-700',
    cancelled: 'bg-red-100 text-red-700',
  }[status] ?? 'bg-gray-100 text-gray-600'
}
</script>
