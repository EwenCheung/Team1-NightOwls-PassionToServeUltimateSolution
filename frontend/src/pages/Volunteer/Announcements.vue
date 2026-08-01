<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="p-4 text-sm text-ink-soft">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <StateBlock variant="error" title="We couldn't load announcements" :description="authError" />
  </div>

  <section v-else class="mx-auto max-w-5xl px-4 md:px-6 py-6">
    <PageHero
      eyebrow="Volunteer"
      title="What's"
      highlight="changed"
      lede="Updates from organisers about the events you're helping with — so a cancellation never reaches you as a surprise on the day."
      accent="coral"
    />

    <!-- Tabs -->
    <nav class="mb-6 inline-flex gap-1 rounded-full border-2 border-line/10 bg-white/70 p-1 backdrop-blur-xl" role="tablist">
      <button
        v-for="tb in tabs"
        :key="tb.key"
        role="tab"
        :aria-selected="tab === tb.key"
        @click="tab = tb.key"
        class="ps-navpill"
        :class="tab === tb.key ? 'ps-navpill-active' : ''"
      >
        <span v-if="tab === tb.key" class="h-2 w-2 shrink-0 rounded-full bg-teal-deep" aria-hidden="true"></span>
        {{ tb.label }}
      </button>
    </nav>

    <StateBlock v-if="errorMsg" class="mb-4" variant="error" title="Something went wrong" :description="errorMsg" />

    <div v-if="loading" class="py-8 flex justify-center">
      <LoadingScreen />
    </div>

    <StateBlock v-else-if="items.length === 0" :title="emptyMessage" :description="emptyHint" />

    <div v-else class="space-y-3">
      <article
        v-for="a in items"
        :key="a.id"
        class="ps-card p-5 transition-colors"
        :class="a.unread
          ? 'bg-brand-tint/50 border-l-[6px] border-l-brand border-y-brand/20 border-r-brand/20'
          : 'bg-white'"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="font-semibold text-ink">{{ a.title }}</h2>
              <span
                v-if="a.unread"
                class="inline-flex items-center gap-1.5 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-white"></span>New
              </span>
            </div>
            <p v-if="a.eventTitle" class="text-sm text-ink-soft mt-0.5">{{ a.eventTitle }}</p>
          </div>
          <span
            v-if="a.type"
            class="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium select-none"
            :class="typeClasses(a.type)"
          >{{ a.type }}</span>
        </div>

        <p class="text-base text-ink-soft mt-2 leading-relaxed">{{ a.description }}</p>

        <p class="text-xs text-ink-soft mt-3">
          {{ a.organizer }} · {{ formatDate(a.createdAt) }}
        </p>
      </article>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" class="mt-6 flex items-center justify-center gap-2">
      <button
        class="min-h-[44px] px-3 rounded border disabled:opacity-40"
        :disabled="page === 1"
        @click="page--"
      >Prev</button>
      <span class="text-sm text-ink-soft">{{ page }} / {{ totalPages }}</span>
      <button
        class="min-h-[44px] px-3 rounded border disabled:opacity-40"
        :disabled="page === totalPages"
        @click="page++"
      >Next</button>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { apiClient } from '@/utils/api'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { markAnnouncementsRead } from '@/composables/useUnreadAnnouncements'

const { loading: loadingUser, error: authError, loadOnce } = useAuth()
onMounted(async () => { try { await loadOnce() } catch {} })

const tabs = [
  { key: 'all', label: 'All' },
  { key: 'assigned', label: 'My Events' },
]
const tab = ref('all')

const items = ref([])
const page = ref(1)
const perPage = 6
const totalPages = ref(1)
const loading = ref(false)
const errorMsg = ref('')

const ENDPOINT_BY_TAB = {
  all: '/volunteer/announcements',
  assigned: '/volunteer/announcements/assigned',
}

const emptyMessage = computed(() =>
  tab.value === 'assigned' ? 'No announcements for your events' : 'No announcements yet'
)
const emptyHint = computed(() =>
  tab.value === 'assigned'
    ? 'Sign up for a shift to see updates about it here'
    : 'Organisers will post updates here'
)

function prettyType(t) {
  switch ((t || '').toLowerCase()) {
    case 'cancelled': return 'Cancelled'
    case 'rescheduled': return 'Rescheduled'
    case 'update': return 'Update'
    case 'new_event': return 'New Event'
    default: return ''
  }
}

// Soft tinted tags, not filled pills — these are passive labels, and a
// solid purple pill reads as a button (purple is the action colour).
function typeClasses(type) {
  const map = {
    Cancelled:   'bg-coral/10 text-coral-deep ring-1 ring-coral/40',
    Rescheduled: 'bg-sun/20 text-sun-deep ring-1 ring-sun/50',
    Update:      'bg-canvas-deep text-ink-soft ring-1 ring-line/15',
    'New Event': 'bg-lime-tint text-lime-deep ring-1 ring-lime-deep/30',
  }
  return map[type] || 'bg-canvas-deep text-ink-soft ring-1 ring-line/15'
}

function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function normalize(rows) {
  return rows.map((r) => ({
    id: r.announcement_id ?? r.id,
    title: r.title,
    description: r.description,
    type: prettyType(r.type),
    organizer: r.name || '',
    eventTitle: r.event_title || '',
    createdAt: r.created_at,
    unread: r.is_read === false,
  }))
}

async function load() {
  loading.value = true
  errorMsg.value = ''
  try {
    const base = ENDPOINT_BY_TAB[tab.value] || ENDPOINT_BY_TAB.all
    const res = await apiClient.get(`${base}?page=${page.value}&numPerPage=${perPage}`)
    items.value = normalize(res?.data ?? [])
    totalPages.value = Math.max(1, Number(res?.totalPages ?? 1))

    // Fire-and-forget so the render isn't held on the read call.
    const unreadIds = items.value.filter((a) => a.unread).map((a) => a.id)
    markAnnouncementsRead('volunteer', unreadIds)
  } catch (e) {
    errorMsg.value = e?.message || 'Failed to load announcements'
  } finally {
    loading.value = false
  }
}

watch(tab, () => { page.value = 1; load() }, { immediate: true })
watch(page, load)
</script>
