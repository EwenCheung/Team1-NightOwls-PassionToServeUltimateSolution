<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-5xl mx-auto px-4 py-6">
      <PageTabs :tabs="learnTabs" class="mb-4" />
      <PageHero
        eyebrow="Learn"
        :title="t('achievements.title')"
        :lede="t('achievements.subtitle')"
        accent="lime"
      />

      <div v-if="loading" class="flex justify-center py-20"><LoadingScreen /></div>

      <StateBlock v-else-if="error" variant="error" :title="t('achievements.failedToLoad')" :description="error" />

      <div v-else class="space-y-10">
        <!-- ── Your learning ─────────────────────────────────────────── -->
        <section>
          <h2 class="ps-display text-2xl mb-4">{{ t('achievements.learningHeading') }}</h2>

          <!-- Certificates first: they're the thing worth showing an employer. -->
          <h3 class="ps-eyebrow !text-ink mb-3">{{ t('achievements.certificatesHeading') }}</h3>
          <div v-if="trackCertificates.length" class="grid gap-4 sm:grid-cols-2">
            <article
              v-for="cert in trackCertificates"
              :key="cert.certificate_id"
              class="ps-card p-5"
            >
              <div class="flex items-start gap-3">
                <span class="text-3xl" aria-hidden="true">{{ cert.track_icon || '🎓' }}</span>
                <div class="min-w-0 flex-1">
                  <p class="ps-eyebrow text-brand-deep">{{ cert.title }}</p>
                  <h4 class="ps-display text-lg mt-0.5">{{ cert.subtitle }}</h4>
                  <p class="text-xs text-ink-soft mt-1">
                    {{ t('achievements.earnedOn', { date: formatDate(cert.completed_on) }) }}
                  </p>
                </div>
              </div>
              <button class="ps-btn ps-btn-primary !min-h-9 !text-xs mt-4 w-full" @click="openCertificate(cert)">
                {{ t('achievements.print') }}
              </button>
            </article>
          </div>

          <!-- Never an empty section: a learner who has finished nothing sees
               how far along they are, which is the person who most needs it. -->
          <div v-else class="ps-card p-5">
            <p class="text-sm text-ink-soft">{{ t('achievements.certificatesEmpty') }}</p>
            <div v-if="inProgress.length" class="mt-4 flex flex-wrap gap-5">
              <div v-for="tr in inProgress" :key="tr.track" class="flex items-center gap-3">
                <div
                  class="grid h-14 w-14 place-items-center rounded-full"
                  :style="{ background: `conic-gradient(var(--color-lime) ${(tr.done / tr.total) * 360}deg, var(--color-canvas-deep) 0deg)` }"
                  aria-hidden="true"
                >
                  <span class="grid h-11 w-11 place-items-center rounded-full border-2 border-line bg-white text-lg">
                    {{ tr.icon }}
                  </span>
                </div>
                <div>
                  <p class="text-xs font-bold text-ink">{{ tr.label }}</p>
                  <p class="text-xs text-ink-soft">{{ t('achievements.trackProgress', { done: tr.done, total: tr.total }) }}</p>
                </div>
              </div>
            </div>
            <RouterLink to="/courses" class="ps-btn ps-btn-ghost !min-h-9 !text-xs mt-4">
              {{ t('achievements.browseCourses') }}
            </RouterLink>
          </div>

          <h3 class="ps-eyebrow !text-ink mt-8 mb-3">{{ t('achievements.badgesHeading') }}</h3>
          <p v-if="!earnedCount" class="text-sm text-ink-soft mb-4">{{ t('achievements.badgesEmpty') }}</p>

          <div class="space-y-6">
            <div v-for="group in badgeGroups" :key="group.track">
              <div class="flex items-baseline gap-2 mb-3">
                <p class="ps-eyebrow text-teal-deep">{{ group.label }}</p>
                <span class="text-[11px] font-bold text-ink-soft">
                  {{ group.earned }}/{{ group.badges.length }}
                </span>
              </div>

              <!-- Medallions, not cards. A badge has to read as a thing you
                   won: circular, filled, ranked. The earlier version was a
                   rectangle with the track's emoji repeated identically on
                   every lesson, which looked like a content card and gave no
                   way to tell lesson 1 from lesson 3. -->
              <div class="flex flex-wrap gap-x-5 gap-y-4">
                <div
                  v-for="b in group.badges"
                  :key="b.course_id"
                  class="w-[92px] text-center"
                  :title="b.earned_at ? `${b.title} — ${t('achievements.earnedOn', { date: formatDate(b.earned_at) })}` : b.title"
                >
                  <div :class="['relative mx-auto w-fit ps-badge', b.earned_at ? '' : 'ps-badge-locked', isFresh(b) ? 'ps-pop-in' : '']">
                    <div
                      :class="[
                        'grid h-[68px] w-[68px] place-items-center rounded-full border-2 text-3xl transition',
                        b.earned_at
                          ? `${group.tone} border-line shadow-[3px_3px_0_0_var(--color-line)]`
                          : 'border-dashed border-line/30 bg-canvas-deep/40 grayscale opacity-45',
                      ]"
                      aria-hidden="true"
                    >{{ b.earned_at ? b.icon : '?' }}</div>

                    <!-- Which lesson in the subject. Without this every badge
                         in a track is visually identical. -->
                    <span
                      :class="[
                        'absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-line text-[11px] font-bold',
                        b.earned_at ? 'bg-white text-ink' : 'bg-canvas-deep text-ink-soft/60',
                      ]"
                    >{{ b.order_in_track }}</span>
                  </div>

                  <p
                    :class="['mt-2 text-[11px] font-bold leading-tight line-clamp-2',
                             b.earned_at ? 'text-ink' : 'text-ink-soft/70']"
                  >{{ b.title }}</p>
                  <p v-if="b.earned_at" class="text-[10px] text-ink-soft mt-0.5">
                    {{ formatDate(b.earned_at) }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- ── Events attended ───────────────────────────────────────── -->
        <section>
          <h2 class="ps-display text-2xl mb-4">{{ t('achievements.eventsHeading') }}</h2>
          <p v-if="!eventCertificates.length" class="text-sm text-ink-soft">
            {{ t('achievements.eventCertsEmpty') }}
          </p>
          <div v-else class="grid gap-4 sm:grid-cols-2">
            <article v-for="cert in eventCertificates" :key="cert.certificate_id" class="ps-card p-5">
              <p class="ps-eyebrow text-teal-deep">{{ cert.title }}</p>
              <h4 class="ps-display text-lg mt-0.5">{{ cert.subtitle }}</h4>
              <p class="text-xs text-ink-soft mt-1">
                {{ t('achievements.earnedOn', { date: formatDate(cert.completed_on) }) }}
                <span v-if="cert.context_json?.organiser"> · {{ cert.context_json.organiser }}</span>
              </p>
              <button class="ps-btn ps-btn-primary !min-h-9 !text-xs mt-4 w-full" @click="openCertificate(cert)">
                {{ t('achievements.print') }}
              </button>
            </article>
          </div>
        </section>
      </div>
    </main>

    <!-- One sheet instance, re-pointed at whichever certificate was clicked.
         Mounting one per card would put a dozen full-size A4 sheets in the DOM
         and give the print target no single answer. -->
    <CertificatePreviewModal
      v-if="active"
      :certificate="active"
      :recipient-name="name"
      @close="active = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import PageTabs from '@/components/PageTabs.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import CertificatePreviewModal from '@/components/Certificate/CertificatePreviewModal.vue'
import { apiClient } from '@/utils/api'
import { learnTabs } from '@/data/beneficiaryTabs'

const { t } = useI18n()

const loading = ref(true)
const error = ref('')
const name = ref('')
const certificates = ref([])
const badges = ref([])
const tracksProgress = ref([])
const active = ref(null)

const trackCertificates = computed(() => certificates.value.filter((c) => c.kind === 'track'))
const eventCertificates = computed(() => certificates.value.filter((c) => c.kind === 'event'))

// Tracks started but not finished. Excludes untouched ones so this reads as
// "what you're partway through", not a catalogue.
const inProgress = computed(() =>
  tracksProgress.value.filter((tr) => tr.done > 0 && tr.done < tr.total)
)

// A distinct medallion colour per subject, so a wall of badges reads as
// several collections rather than one undifferentiated grid.
//
// Chosen by hashing the track slug rather than by position, so the colours are
// stable: adding a subject doesn't reshuffle every existing badge, and a new
// track gets one for free without a frontend change — the same principle as
// course_tracks.label and .icon.
const TONES = ['!bg-lime', '!bg-brand-tint', '!bg-sun/50', '!bg-coral/40', '!bg-teal/30']
function toneFor(track) {
  let h = 0
  for (let i = 0; i < track.length; i++) h = (h * 31 + track.charCodeAt(i)) >>> 0
  return TONES[h % TONES.length]
}

const earnedCount = computed(() => badges.value.filter((b) => b.earned_at).length)

// Grouped by track using the label the API resolved from course_tracks, rather
// than a page-local GROUP_ORDER constant duplicating the backend's track list.
const badgeGroups = computed(() => {
  const out = []
  for (const b of badges.value) {
    let g = out.find((x) => x.track === b.track)
    if (!g) out.push((g = { track: b.track, label: b.track_label, tone: toneFor(b.track), badges: [], earned: 0 }))
    g.badges.push(b)
    if (b.earned_at) g.earned += 1
  }
  // Subjects you've started come first — an untouched track shouldn't push
  // your actual collection below the fold.
  return out.sort((a, b) => (b.earned > 0) - (a.earned > 0) || b.earned - a.earned)
})

onMounted(async () => {
  try {
    const data = await apiClient.get('/beneficiary/awards')
    name.value = data.name ?? ''
    certificates.value = data.certificates ?? []
    badges.value = data.badges ?? []
    tracksProgress.value = data.tracks_progress ?? []
  } catch (e) {
    error.value = e.message || 'Failed to load achievements.'
  } finally {
    loading.value = false
  }
})

// Badges earned in the last day get the one-shot pop. Time-based rather than
// localStorage-tracked: this page is a trophy cabinet people revisit, and a
// "seen" flag would mean the animation fires exactly once, ever, most likely
// on a tab they were not looking at.
function isFresh(badge) {
  if (!badge.earned_at) return false
  return Date.now() - new Date(badge.earned_at).getTime() < 864e5
}

function openCertificate(cert) {
  active.value = cert
}

function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>
