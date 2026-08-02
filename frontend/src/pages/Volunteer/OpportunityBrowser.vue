<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-5xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="Volunteer"
        title="Where you're"
        highlight="needed"
        lede="Events looking for help right now, ranked by how well they fit your skills, languages and availability."
        accent="lime"
      />

      <!-- Profile incomplete banner -->
      <div v-if="profileIncomplete" class="ps-card mb-6 flex items-start gap-3.5 !bg-sun/25 p-4">
        <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-line bg-sun text-lg" aria-hidden="true">!</span>
        <div>
          <p class="text-sm font-bold text-ink">Complete your profile to see your match score</p>
          <p class="mt-1 text-xs leading-relaxed text-ink-soft">
            Add your skills and languages in
            <RouterLink to="/volunteer/profile" class="font-semibold underline">your profile</RouterLink>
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
          class="ps-input max-w-md flex-1 min-w-[200px]"
        />
        <button
          v-if="!profileIncomplete"
          @click="sortByMatch = !sortByMatch"
          :class="sortByMatch ? 'ps-btn-lime' : 'ps-btn-ghost'"
          class="ps-btn"
          :aria-pressed="sortByMatch"
        >
          {{ sortByMatch ? '✓ Sorted by match' : 'Sort by match' }}
        </button>
      </div>

      <!-- Loading -->
      <StateBlock v-if="loading" variant="loading" title="Finding your best matches"
        description="Scoring each event against your skills, languages and availability." />

      <!-- Error -->
      <StateBlock v-else-if="error" variant="error" title="We couldn't load opportunities" :description="error" />

      <!-- Empty -->
      <StateBlock v-else-if="filtered.length === 0" title="No opportunities found"
        description="Nothing matches your search right now. Clear the search box to see every event looking for help." />

      <!-- Grid -->
      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="ev in filtered"
          :key="ev.event_id"
          class="ps-card ps-hover-lift flex flex-col overflow-hidden"
        >
          <img v-if="ev.poster" :src="ev.poster" alt="" class="h-40 w-full border-b-2 border-line object-cover" />
          <div class="p-4 flex flex-col flex-1">
            <!-- Match badge -->
            <div v-if="ev.match_score !== null && ev.match_score !== undefined" class="mb-2">
              <div class="relative inline-block group">
                <span
                  :class="scoreBadgeClass(ev.match_score)"
                  class="cursor-default rounded-full border-2 px-3 py-1 text-xs font-bold"
                >
                  {{ ev.match_score }}% match
                </span>
                <!-- Tooltip -->
                <div
                  v-if="ev.match_reason"
                  class="absolute left-0 top-8 z-10 hidden w-60 rounded-2xl border-2 border-line bg-ink px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-xl group-hover:block"
                >
                  <span class="ps-eyebrow mb-1 block !text-lime">AI · Why this matches you</span>
                  {{ ev.match_reason }}
                </div>
              </div>
            </div>

            <p class="ps-eyebrow mb-2 text-teal-deep">{{ ev.operator_name }}</p>
            <h2 class="ps-display mb-2 line-clamp-2 text-xl">{{ ev.title }}</h2>
            <p class="text-xs text-ink-soft mb-1">
              {{ formatDate(ev.start_ts) }}
              <span v-if="ev.location"> · {{ ev.location }}</span>
            </p>
            <p class="text-xs text-ink-soft mb-3">
              {{ ev.num_volunteers }} / {{ ev.max_volunteers }} volunteers filled
            </p>
            <div class="mt-auto">
              <!-- Already signed up -->
              <div v-if="ev.my_status" class="flex items-center gap-2">
                <span :class="statusClass(ev.my_status)" class="rounded-full border-2 px-3 py-1 text-xs font-bold">
                  {{ capitalize(ev.my_status) }}
                </span>
                <button
                  v-if="ev.my_status === 'pending' || ev.my_status === 'confirmed'"
                  @click="withdraw(ev)"
                  :disabled="acting === ev.event_id"
                  class="ps-btn ps-btn-ghost !min-h-9 !px-3 !text-xs !text-coral-deep"
                >Withdraw</button>
              </div>
              <!-- Can sign up -->
              <button
                v-else-if="ev.num_volunteers < ev.max_volunteers"
                @click="signUp(ev)"
                :disabled="acting === ev.event_id"
                class="ps-btn ps-btn-primary w-full"
              >
                {{ acting === ev.event_id ? 'Signing up…' : 'Sign Up' }}
              </button>
              <!-- Full -->
              <span v-else class="ps-eyebrow">Fully booked</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { SG_TZ } from '@/utils/datetime'
import { ref, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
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
  // Band is carried by the fill AND by the ink-outline on the strong band, so
  // the ranking is still readable without colour discrimination.
  if (score >= 75) return 'bg-lime text-ink border-line'
  if (score >= 45) return 'bg-sun text-ink border-sun-deep/40'
  return 'bg-canvas-deep text-ink-soft border-line/20'
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', {
    timeZone: SG_TZ,
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : '' }

function statusClass(status) {
  return {
    pending:   'bg-sun/30 text-sun-deep border-sun/50',
    confirmed: 'bg-lime text-ink border-line',
    completed: 'bg-brand-tint text-brand-deep border-brand/25',
    cancelled: 'bg-coral/20 text-coral-deep border-coral/40',
  }[status] ?? 'bg-canvas-deep text-ink-soft border-line/15'
}
</script>
