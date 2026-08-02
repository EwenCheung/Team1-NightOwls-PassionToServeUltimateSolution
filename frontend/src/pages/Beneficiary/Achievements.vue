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
            <div v-if="inProgress.length" class="mt-4 space-y-3">
              <div v-for="tr in inProgress" :key="tr.track">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-ink">{{ tr.icon }} {{ tr.label }}</span>
                  <span class="text-ink-soft">{{ t('achievements.trackProgress', { done: tr.done, total: tr.total }) }}</span>
                </div>
                <div class="mt-1 h-2 rounded-full border-2 border-line/15 bg-canvas-deep overflow-hidden">
                  <div class="h-full bg-lime" :style="{ width: `${(tr.done / tr.total) * 100}%` }"></div>
                </div>
              </div>
            </div>
            <RouterLink to="/courses" class="ps-btn ps-btn-ghost !min-h-9 !text-xs mt-4">
              {{ t('achievements.browseCourses') }}
            </RouterLink>
          </div>

          <h3 class="ps-eyebrow !text-ink mt-8 mb-3">{{ t('achievements.badgesHeading') }}</h3>
          <p v-if="!badges.length" class="text-sm text-ink-soft">{{ t('achievements.badgesEmpty') }}</p>
          <div v-else class="space-y-5">
            <div v-for="group in badgeGroups" :key="group.track">
              <p class="ps-eyebrow text-teal-deep mb-2">{{ group.label }}</p>
              <div class="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                <div v-for="b in group.badges" :key="b.course_id" class="ps-card p-3 text-center">
                  <div class="text-3xl" aria-hidden="true">{{ b.icon }}</div>
                  <p class="text-xs font-bold text-ink mt-1.5 line-clamp-2">{{ b.title }}</p>
                  <p class="text-[10px] text-ink-soft mt-1">{{ formatDate(b.earned_at) }}</p>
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

// Grouped by track using the label the API resolved from course_tracks, rather
// than a page-local GROUP_ORDER constant duplicating the backend's track list.
const badgeGroups = computed(() => {
  const out = []
  for (const b of badges.value) {
    let g = out.find((x) => x.track === b.track)
    if (!g) out.push((g = { track: b.track, label: b.track_label, badges: [] }))
    g.badges.push(b)
  }
  return out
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

function openCertificate(cert) {
  active.value = cert
}

function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>
