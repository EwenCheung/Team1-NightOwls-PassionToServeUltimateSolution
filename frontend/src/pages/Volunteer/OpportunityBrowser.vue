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
      <StateBlock v-else-if="filtered.length === 0" title="Nothing matches that search"
        description="Clear the search box to see every event still looking for help — there's usually something.">
        <button v-if="search" class="ps-btn ps-btn-lime" @click="search = ''">Show all events</button>
      </StateBlock>

      <!-- Grid -->
      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="(ev, i) in filtered"
          :key="ev.event_id"
          class="ps-card ps-hover-lift ps-stagger flex flex-col overflow-hidden"
          :style="{ animationDelay: `${Math.min(i, 8) * 45}ms` }"
        >
          <img v-if="ev.poster" :src="ev.poster" alt="" class="h-40 w-full border-b-2 border-line object-cover" />
          <div class="p-4 flex flex-col flex-1">
            <!-- Match band. Was a hover-only tooltip, which meant that on a
                 phone — this app's primary device — a volunteer saw a bare
                 percentage and never the reason behind it. Tap-to-expand is
                 reachable on every device. -->
            <div v-if="ev.match_score !== null && ev.match_score !== undefined" class="mb-2">
              <button
                v-if="ev.match_reason"
                type="button"
                @click="openReason = openReason === ev.event_id ? null : ev.event_id"
                :aria-expanded="openReason === ev.event_id"
                :class="scoreBand(ev.match_score).class"
                class="inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-bold"
              >
                {{ scoreBand(ev.match_score).label }}
                <span class="opacity-60">{{ ev.match_score }}%</span>
                <svg class="h-3 w-3 transition-transform" :class="openReason === ev.event_id ? 'rotate-180' : ''"
                     viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.585l3.71-3.354a.75.75 0 111.02 1.1l-4.22 3.815a.75.75 0 01-1.02 0L5.21 8.33a.75.75 0 01.02-1.12z" clip-rule="evenodd"/>
                </svg>
              </button>
              <span
                v-else
                :class="scoreBand(ev.match_score).class"
                class="inline-block rounded-full border-2 px-3 py-1 text-xs font-bold"
              >{{ scoreBand(ev.match_score).label }}</span>

              <div v-if="openReason === ev.event_id" class="mt-2 rounded-2xl border-2 border-line bg-ink px-3.5 py-2.5 text-xs leading-relaxed text-white">
                <span class="ps-eyebrow mb-1 block !text-lime">AI · Why this matches you</span>
                {{ ev.match_reason }}
              </div>
            </div>

            <p class="ps-eyebrow mb-2 text-teal-deep">{{ ev.operator_name }}</p>
            <h2 class="ps-display mb-2 line-clamp-2 text-xl">{{ ev.title }}</h2>
            <p class="text-xs text-ink-soft mb-1">
              {{ formatDate(ev.start_ts) }}
              <span v-if="ev.location"> · {{ ev.location }}</span>
            </p>
            <p class="text-xs mb-3" :class="volunteerSpots(ev).tone">
              {{ volunteerSpots(ev).text }}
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
              <!-- Full. A hard stop is a dead end: offer to come back to them
                   instead, which also gives operators demand data they've
                   never had for an over-subscribed event. -->
              <div v-else class="flex flex-col gap-1.5">
                <span class="ps-eyebrow">Team is full</span>
                <button
                  type="button"
                  class="ps-btn ps-btn-ghost !min-h-9 !text-xs"
                  :disabled="notified.has(ev.event_id)"
                  @click="notifyMe(ev)"
                >
                  {{ notified.has(ev.event_id) ? "✓ We'll let you know" : 'Tell me if a place opens' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <CbdEffects v-if="showConfetti" cbd="volunteer" @complete="showConfetti = false" />
  </div>
</template>

<script setup>
import { SG_TZ } from '@/utils/datetime'
import { ref, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import CbdEffects from '@/components/Animations/CbdEffects.vue'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'

const { showSuccess, showError, showInfo } = useToast()
const showConfetti = ref(false)

const opportunities = ref([])
const profileIncomplete = ref(false)
const loading = ref(true)
const error = ref('')
const search = ref('')
const sortByMatch = ref(false)
const acting = ref(null)
// Which card has its AI match reason expanded. One at a time — several open
// explanations turn a scannable grid into a wall of text.
const openReason = ref(null)

// "Tell me if a place opens" on a full event.
// ponytail: intent is remembered in localStorage only — there is no waitlist
// table yet, so nothing actually notifies. Swap for a POST to a
// volunteer_waitlist row when the backend has one; the UI here won't change.
const NOTIFY_KEY = 'volunteer_waitlist_intent'
const notified = ref(new Set(JSON.parse(localStorage.getItem(NOTIFY_KEY) || '[]')))

function notifyMe(ev) {
  notified.value = new Set([...notified.value, ev.event_id])
  localStorage.setItem(NOTIFY_KEY, JSON.stringify([...notified.value]))
  showSuccess("Noted — we'll tell you if a place opens up")
}

// Spots left beats a bare fraction: "3 spots left" is an invitation, and
// "6 volunteers signed up" is social proof. "0 / 8" is neither.
function volunteerSpots(ev) {
  const filled = ev.num_volunteers ?? 0
  const max = ev.max_volunteers ?? 0
  const left = Math.max(0, max - filled)
  if (left === 0) return { text: `Team is full · ${filled} volunteering`, tone: 'text-ink-soft' }
  if (filled === 0) return { text: `Be the first to help — ${left} places open`, tone: 'text-teal-deep font-semibold' }
  if (left <= Math.max(1, Math.round(max * 0.25))) {
    return { text: `Almost there — only ${left} place${left === 1 ? '' : 's'} left`, tone: 'text-coral-deep font-semibold' }
  }
  return { text: `${filled} volunteering · ${left} places left`, tone: 'text-ink-soft' }
}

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
    // Saying yes to a shift is the one moment worth celebrating on this side
    // of the app — beneficiaries already get this on event registration, and
    // volunteers are the scarcer resource of the two.
    showConfetti.value = true
    showSuccess(`You're in for ${ev.title} — ${ev.operator_name} will confirm your spot`)
  } catch (e) {
    showError(e.message || "Couldn't sign you up — please try again")
  } finally {
    acting.value = null
  }
}

async function withdraw(ev) {
  // Withdrawing was instant and irreversible-feeling. Confirm, but never
  // scold — someone who withdraws today may come back next month.
  if (!window.confirm(`Withdraw from ${ev.title}? Your spot goes back to the pool.`)) return
  acting.value = ev.event_id
  try {
    await apiClient.delete(`/volunteer/opportunities/${ev.event_id}/signup`)
    ev.my_status = null
    ev.my_assignment_id = null
    ev.num_volunteers = Math.max(0, ev.num_volunteers - 1)
    showInfo('No problem — the spot is open again')
  } catch (e) {
    showError(e.message || "Couldn't withdraw — please try again")
  } finally {
    acting.value = null
  }
}

// Bands, not raw percentages. An unexplained "22% match" reads as a rejection,
// and that event still needs a body — "Open to all" invites where a low number
// repels. The number stays available as secondary text for anyone who wants it.
function scoreBand(score) {
  if (score >= 75) return { label: 'Great fit', class: 'bg-lime text-ink border-line' }
  if (score >= 45) return { label: 'Good fit',  class: 'bg-sun text-ink border-sun-deep/40' }
  return { label: 'Open to all', class: 'bg-brand-tint text-brand-deep border-brand/25' }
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
