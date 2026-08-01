<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-3xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="Volunteer"
        title="Hours &"
        highlight="certificates"
        lede="Every shift you've completed, and the certificates you've earned for them."
        accent="sun"
      />

      <div v-if="loading" class="flex justify-center py-20">
        <LoadingScreen />
      </div>

      <StateBlock v-else-if="error" variant="error" title="Something went wrong" :description="error" />

      <template v-else>
        <!-- Top section: summary (left) + org card (right) -->
        <div class="flex flex-col md:flex-row gap-6 mb-8">
          <!-- Left: summary -->
          <div class="flex-1">
            <h2 class="text-lg font-semibold text-gray-800 mb-3">Your volunteering summary</h2>
            <div class="grid grid-cols-3 gap-4">
              <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
                <p class="text-4xl font-bold text-purple-700">{{ summary.total_hours ?? 0 }}</p>
                <p class="text-sm text-gray-500 mt-1">Total Hours</p>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
                <p class="text-4xl font-bold text-purple-700">{{ summary.total_shifts ?? 0 }}</p>
                <p class="text-sm text-gray-500 mt-1">Completed Shifts</p>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
                <p class="text-4xl font-bold" :class="attendanceRateColor">
                  {{ attendanceRate !== null ? `${attendanceRate}%` : '—' }}
                </p>
                <p class="text-sm text-gray-500 mt-1">Attendance Rate</p>
              </div>
            </div>

            <!-- Progress to next hour badge -->
            <div v-if="nextHourMilestone" class="mt-4 bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div class="flex justify-between text-xs text-gray-500 mb-1.5">
                <span>Progress to next badge</span>
                <span class="font-medium text-purple-700">{{ nextHourMilestone.current }} / {{ nextHourMilestone.target }} hrs</span>
              </div>
              <div class="w-full bg-gray-100 rounded-full h-2">
                <div
                  class="bg-purple-500 h-2 rounded-full transition-all duration-500"
                  :style="{ width: `${Math.min(100, (nextHourMilestone.current / nextHourMilestone.target) * 100)}%` }"
                ></div>
              </div>
            </div>

            <!-- Download buttons -->
            <button
              @click="printCertificate"
              :disabled="!summary.total_hours || summary.total_hours <= 0"
              class="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
              :class="summary.total_hours > 0
                ? 'bg-purple-600 text-white hover:bg-purple-700'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Certificate
            </button>

            <button
              @click="printServiceRecord"
              :disabled="!summary.total_hours || summary.total_hours <= 0"
              class="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors border"
              :class="summary.total_hours > 0
                ? 'border-purple-300 text-purple-700 hover:bg-purple-50'
                : 'border-gray-200 text-gray-400 cursor-not-allowed'"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Service Record
            </button>

            <p v-if="!summary.total_hours || summary.total_hours <= 0" class="text-xs text-gray-400 text-center mt-1">
              Complete a shift to unlock your certificate.
            </p>
          </div>

          <!-- Right: org card -->
          <div class="md:w-64">
            <h2 class="text-lg font-semibold text-gray-800 mb-3">I am volunteering for</h2>
            <div class="bg-purple-50 border border-purple-100 rounded-xl p-4">
              <p class="font-semibold text-gray-900 text-sm">Passion to Serve</p>
              <p class="text-xs text-gray-500 mt-1 leading-relaxed">
                Supporting migrant workers in Singapore through distribution, wellness, and skill-enhancement events.
              </p>
            </div>
          </div>
        </div>

        <!-- ── BADGES ─────────────────────────────────────────────────── -->
        <div class="mb-8">
          <h2 class="font-semibold text-gray-700 mb-4">Your Badges</h2>

          <!-- Streak widget -->
          <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-4 flex items-center justify-around text-center">
            <div>
              <p class="text-2xl">🔥</p>
              <p class="text-2xl font-bold text-purple-700 mt-1">{{ streak.current_weeks }}</p>
              <p class="text-xs text-gray-500 mt-0.5">Current streak</p>
              <p class="text-xs text-gray-400">weeks</p>
            </div>
            <div class="w-px h-12 bg-gray-100"></div>
            <div>
              <p class="text-2xl">🏆</p>
              <p class="text-2xl font-bold text-amber-600 mt-1">{{ streak.personal_best_weeks }}</p>
              <p class="text-xs text-gray-500 mt-0.5">Personal best</p>
              <p class="text-xs text-gray-400">weeks</p>
            </div>
          </div>

          <!-- Badge groups -->
          <div v-if="badgeGroups.length === 0" class="text-center py-8 text-gray-400 text-sm">
            No badges loaded yet.
          </div>

          <div v-else class="space-y-6">
            <div v-for="group in badgeGroups" :key="group.name">
              <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">{{ groupLabel(group.name) }}</h3>
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                <div
                  v-for="badge in group.badges"
                  :key="badge.badge_key"
                  class="relative rounded-xl border p-3 flex flex-col items-center text-center transition-all group/badge cursor-default"
                  :class="badge.earned
                    ? 'bg-white border-purple-100 shadow-sm'
                    : 'bg-gray-50 border-gray-100'"
                >
                  <!-- Icon -->
                  <div
                    class="text-2xl mb-2 w-12 h-12 rounded-full flex items-center justify-center"
                    :class="badge.earned ? 'bg-purple-50' : 'bg-gray-100'"
                  >
                    <span v-if="badge.earned">{{ badge.icon }}</span>
                    <span v-else class="text-gray-300 text-xl font-bold select-none">?</span>
                  </div>

                  <!-- Label — always shown -->
                  <p
                    class="text-xs font-semibold leading-tight mb-1"
                    :class="badge.earned ? 'text-gray-800' : 'text-gray-500'"
                  >
                    {{ badge.label }}
                  </p>

                  <!-- Earned date or progress bar or how-to hint -->
                  <template v-if="badge.earned">
                    <p class="text-xs text-purple-500">{{ formatDate(badge.earned_at) }}</p>
                  </template>
                  <template v-else-if="badge.progress">
                    <div class="w-full mt-1">
                      <div class="flex justify-between text-xs text-gray-400 mb-0.5">
                        <span>{{ badge.progress.current }}</span>
                        <span>{{ badge.progress.target }}</span>
                      </div>
                      <div class="w-full bg-gray-200 rounded-full h-1.5">
                        <div
                          class="bg-purple-300 h-1.5 rounded-full"
                          :style="{ width: `${Math.min(100, (badge.progress.current / badge.progress.target) * 100)}%` }"
                        ></div>
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <p class="text-xs text-gray-400 leading-snug">{{ badge.description }}</p>
                  </template>

                  <!-- Hover tooltip for earned badges -->
                  <div
                    v-if="badge.earned"
                    class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg w-44 pointer-events-none opacity-0 group-hover/badge:opacity-100 transition-opacity z-10 shadow-lg"
                  >
                    {{ badge.description }}
                    <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ── REWARDS / VOUCHERS ──────────────────────────────────────── -->
        <div class="mb-8">
          <h2 class="font-semibold text-gray-700 mb-1">Rewards</h2>
          <p class="text-xs text-gray-400 mb-4">Earn badges to unlock vouchers from our partners.</p>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              v-for="voucher in voucherList"
              :key="voucher.badge_key"
              class="rounded-xl border overflow-hidden flex flex-col transition-all"
              :class="voucher.earned
                ? 'bg-white border-purple-100 shadow-sm'
                : 'bg-gray-50 border-gray-100'"
            >
              <!-- Brand logo banner -->
              <div
                class="h-24 flex items-center justify-center p-4"
                :class="voucher.earned ? 'bg-gray-50' : 'bg-gray-100'"
              >
                <img
                  :src="voucher.logo"
                  :alt="voucher.partner"
                  class="max-h-full max-w-full object-contain transition-all"
                  :class="voucher.earned ? '' : 'grayscale opacity-40'"
                />
              </div>

              <div class="flex-1 p-4">
                <p
                  class="text-xs font-bold uppercase tracking-wide mb-0.5"
                  :class="voucher.earned ? 'text-purple-600' : 'text-gray-400'"
                >{{ voucher.partner }}</p>
                <p
                  class="text-sm font-semibold leading-snug"
                  :class="voucher.earned ? 'text-gray-800' : 'text-gray-400'"
                >{{ voucher.reward }}</p>

                <!-- Earned: redemption code -->
                <template v-if="voucher.earned">
                  <div class="mt-2 flex items-center gap-2">
                    <code class="text-xs bg-purple-50 border border-purple-100 text-purple-700 px-2 py-0.5 rounded font-mono tracking-wider">{{ voucher.code }}</code>
                    <button
                      @click="copyCode(voucher.code, voucher.badge_key)"
                      class="text-xs text-purple-500 hover:text-purple-700 font-medium"
                    >{{ copiedKey === voucher.badge_key ? 'Copied!' : 'Copy' }}</button>
                  </div>
                </template>

                <!-- Locked: which badge unlocks it -->
                <template v-else>
                  <p class="mt-1 text-xs text-gray-400">
                    Earn <span class="font-semibold">{{ voucher.unlock_label }}</span> to unlock
                  </p>
                </template>
              </div>
            </div>
          </div>
        </div>

        <!-- Session list -->
        <div class="flex items-center justify-between mb-3">
          <h2 class="font-semibold text-gray-700">Volunteer Sessions</h2>
          <p v-if="certificates.length > 0" class="text-xs text-gray-400">
            {{ certificates.length }} sessions total
          </p>
        </div>

        <div v-if="certificates.length === 0" class="text-center py-12 text-gray-400 text-sm">
          No sessions yet. Complete a shift to see your history here.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="cert in pagedCertificates"
            :key="cert.certificate_id"
            class="ps-card ps-hover-lift flex items-center gap-4 p-4"
          >
            <div class="grid h-12 w-12 flex-shrink-0 place-items-center rounded-full border-2 border-line bg-lime">
              <svg class="h-5 w-5 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <p class="ps-display truncate text-lg">{{ cert.title ?? 'Passion to Serve Event' }}</p>
              <p class="mt-0.5 text-xs text-ink-soft">
                <span v-if="cert.start_ts && cert.end_ts">
                  {{ formatDate(cert.start_ts) }} – {{ formatDate(cert.end_ts) }}
                </span>
                <span v-else>{{ formatDate(cert.issued_at) }}</span>
                <span v-if="cert.operator_name"> · {{ cert.operator_name }}</span>
              </p>
              <p v-if="cert.hours" class="ps-eyebrow mt-1 text-teal-deep">{{ cert.hours }}h</p>
            </div>
            <a
              v-if="cert.certificate_url"
              :href="cert.certificate_url"
              target="_blank"
              rel="noopener"
              class="ps-btn ps-btn-ghost !min-h-10 flex-shrink-0 !text-xs"
            >Download</a>
          </div>

          <!-- Pagination -->
          <div v-if="totalPages > 1" class="flex items-center justify-between pt-2">
            <button
              @click="sessionPage--"
              :disabled="sessionPage === 1"
              class="flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border transition-colors"
              :class="sessionPage === 1 ? 'border-gray-100 text-gray-300 cursor-not-allowed' : 'border-gray-200 text-gray-600 hover:bg-gray-50'"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            <span class="text-xs text-gray-400">Page {{ sessionPage }} of {{ totalPages }}</span>
            <button
              @click="sessionPage++"
              :disabled="sessionPage === totalPages"
              class="flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border transition-colors"
              :class="sessionPage === totalPages ? 'border-gray-100 text-gray-300 cursor-not-allowed' : 'border-gray-200 text-gray-600 hover:bg-gray-50'"
            >
              Next
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </template>
    </main>

    <!-- New badge toast -->
    <Transition name="toast">
      <div
        v-if="toastBadge"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white border border-purple-200 shadow-lg rounded-2xl px-5 py-3 flex items-center gap-3 max-w-xs w-full"
      >
        <span class="text-2xl">{{ toastBadge.icon }}</span>
        <div>
          <p class="text-xs font-semibold text-purple-700">New badge earned!</p>
          <p class="text-sm font-bold text-gray-800">{{ toastBadge.label }}</p>
        </div>
        <button @click="dismissToast" class="ml-auto text-gray-300 hover:text-gray-500 text-lg leading-none">&times;</button>
      </div>
    </Transition>

    <!-- Hidden printable components -->
    <VolunteerCertificate
      :volunteerName="volunteerName"
      :totalHours="Number(summary.total_hours ?? 0)"
    />
    <VolunteerServiceRecord
      :volunteerName="volunteerName"
      :totalHours="Number(summary.total_hours ?? 0)"
      :certificates="certificates"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import VolunteerCertificate from '@/components/Volunteer/VolunteerCertificate.vue'
import VolunteerServiceRecord from '@/components/Volunteer/VolunteerServiceRecord.vue'
import { apiClient } from '@/utils/api'
import yakunLogo from '@/assets/yakun.png'
import ntucLogo  from '@/assets/ntuc.jpg'
import grabLogo  from '@/assets/grab.png'

const certificates    = ref([])
const summary         = ref({})
const volunteerName   = ref('')
const loading         = ref(true)
const error           = ref('')

const badges            = ref([])
const streak            = ref({ current_weeks: 0, personal_best_weeks: 0 })
const nextHourMilestone = ref(null)
const attendanceRate    = ref(null)

const SESSION_PAGE_SIZE = 5
const sessionPage       = ref(1)

const totalPages = computed(() => Math.ceil(certificates.value.length / SESSION_PAGE_SIZE))
const pagedCertificates = computed(() => {
  const start = (sessionPage.value - 1) * SESSION_PAGE_SIZE
  return certificates.value.slice(start, start + SESSION_PAGE_SIZE)
})

const attendanceRateColor = computed(() => {
  if (attendanceRate.value === null) return 'text-gray-400'
  if (attendanceRate.value >= 90) return 'text-green-600'
  if (attendanceRate.value >= 70) return 'text-amber-500'
  return 'text-orange-500'
})

const toastQueue      = ref([])
const toastBadge      = ref(null)
let toastTimer        = null

// ── Hardcoded voucher catalogue (hackathon demo) ─────────────────────────
const VOUCHER_CATALOGUE = [
  {
    badge_key:    'hours_25',
    partner:      'Ya Kun Kaya Toast',
    reward:       'Free Set A (kaya toast + soft-boiled eggs + drink)',
    code:         'YAKUN-PTS-25HR',
    logo:         yakunLogo,
    unlock_label: '25 Hours',
  },
  {
    badge_key:    'hours_50',
    partner:      'NTUC FairPrice',
    reward:       '$5 e-voucher',
    code:         'NTUC-PTS-50HR',
    logo:         ntucLogo,
    unlock_label: '50 Hours',
  },
  {
    badge_key:    'member_1y',
    partner:      'Grab',
    reward:       '$20 GrabFood voucher — thank you for 1 year!',
    code:         'GRAB-PTS-1YEAR',
    logo:         grabLogo,
    unlock_label: '1-Year Member',
  },
]

const copiedKey = ref(null)

function copyCode(code, key) {
  navigator.clipboard.writeText(code).then(() => {
    copiedKey.value = key
    setTimeout(() => { copiedKey.value = null }, 2000)
  })
}

const GROUP_LABELS = {
  hours:       'Hour Milestones',
  consistency: 'Consistency',
  streak:      'Streak',
  first_times: 'First Times',
  depth:       'Depth',
  tenure:      'Tenure',
  comeback:    'Comeback',
}

function groupLabel(name) {
  return GROUP_LABELS[name] ?? name
}

const GROUP_ORDER = ['hours', 'streak', 'consistency', 'first_times', 'depth', 'tenure', 'comeback']

const earnedBadgeKeys = computed(() => new Set(badges.value.filter(b => b.earned).map(b => b.badge_key)))

const voucherList = computed(() =>
  VOUCHER_CATALOGUE.map(v => ({ ...v, earned: earnedBadgeKeys.value.has(v.badge_key) }))
)

const badgeGroups = computed(() => {
  const map = {}
  for (const b of badges.value) {
    if (!map[b.group_name]) map[b.group_name] = []
    map[b.group_name].push(b)
  }
  return GROUP_ORDER
    .filter(g => map[g])
    .map(g => ({ name: g, badges: map[g] }))
})

onMounted(async () => {
  try {
    const [certData, badgeData] = await Promise.all([
      apiClient.get('/volunteer/certificates'),
      apiClient.get('/volunteer/badges'),
    ])
    certificates.value  = certData.certificates
    summary.value       = certData.summary
    volunteerName.value = certData.volunteerName ?? ''

    badges.value            = badgeData.badges ?? []
    streak.value            = badgeData.streak ?? { current_weeks: 0, personal_best_weeks: 0 }
    nextHourMilestone.value = badgeData.next_hour_milestone ?? null
    attendanceRate.value    = badgeData.attendance_rate ?? null

    checkNewBadges(badgeData.badges ?? [])
  } catch (e) {
    error.value = e.message || 'Failed to load data.'
  } finally {
    loading.value = false
  }
})

function checkNewBadges(allBadges) {
  const storageKey = `seen_badges_${volunteerName.value || 'default'}`
  const seen = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]'))

  const newOnes = allBadges.filter(b => b.earned && !seen.has(b.badge_key))

  // Update localStorage with everything earned now
  const allEarned = allBadges.filter(b => b.earned).map(b => b.badge_key)
  localStorage.setItem(storageKey, JSON.stringify(allEarned))

  if (newOnes.length > 0) {
    toastQueue.value = [...newOnes]
    showNextToast()
  }
}

function showNextToast() {
  if (toastQueue.value.length === 0) return
  toastBadge.value = toastQueue.value.shift()
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastBadge.value = null
    setTimeout(showNextToast, 400)
  }, 4000)
}

function dismissToast() {
  clearTimeout(toastTimer)
  toastBadge.value = null
  setTimeout(showNextToast, 400)
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}

function printWithElement(elementId) {
  const el = document.getElementById(elementId)
  if (!el) return
  el.classList.add('print-active')
  window.onafterprint = () => el.classList.remove('print-active')
  window.print()
}

function printCertificate() {
  printWithElement('volunteer-certificate')
}

function printServiceRecord() {
  printWithElement('volunteer-service-record')
}
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 1.5rem);
}
</style>
