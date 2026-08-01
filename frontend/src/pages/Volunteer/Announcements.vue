<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="p-4 text-sm text-neutral-500">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8 text-red-600">
    {{ authError }}
  </div>

  <section v-else class="mx-auto max-w-5xl px-4 md:px-6 py-6">
    <h1 class="text-2xl font-bold text-gray-900">Announcements</h1>
    <p class="text-sm text-gray-500 mt-1 mb-5">
      Updates from organisers about the events you're helping with.
    </p>

    <!-- Tabs -->
    <nav class="flex gap-1 border-b border-gray-200 mb-5" role="tablist">
      <button
        v-for="tb in tabs"
        :key="tb.key"
        role="tab"
        :aria-selected="tab === tb.key"
        @click="tab = tb.key"
        class="min-h-[44px] px-4 text-sm font-medium border-b-2 -mb-px transition-colors"
        :class="tab === tb.key
          ? 'border-purple-600 text-purple-700'
          : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'"
      >{{ tb.label }}</button>
    </nav>

    <div v-if="errorMsg" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 mb-4">
      {{ errorMsg }}
    </div>

    <div v-if="loading" class="py-8 flex justify-center">
      <LoadingScreen />
    </div>

    <div v-else-if="items.length === 0" class="text-center py-16">
      <p class="text-gray-500 text-lg">{{ emptyMessage }}</p>
      <p class="text-gray-400 text-sm mt-2">{{ emptyHint }}</p>
    </div>

    <div v-else class="space-y-3">
      <article
        v-for="a in items"
        :key="a.id"
        class="rounded-xl border p-4 transition-colors"
        :class="a.unread
          ? 'bg-purple-50/60 border-l-4 border-l-purple-500 border-y-purple-200 border-r-purple-200'
          : 'bg-white'"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="font-semibold text-gray-900">{{ a.title }}</h2>
              <span
                v-if="a.unread"
                class="inline-flex items-center gap-1.5 rounded-full bg-purple-600 px-2 py-0.5 text-xs font-semibold text-white"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-white"></span>New
              </span>
            </div>
            <p v-if="a.eventTitle" class="text-sm text-gray-500 mt-0.5">{{ a.eventTitle }}</p>
          </div>
          <span
            v-if="a.type"
            class="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium select-none"
            :class="typeClasses(a.type)"
          >{{ a.type }}</span>
        </div>

        <p class="text-base text-gray-700 mt-2 leading-relaxed">{{ a.description }}</p>

        <p class="text-xs text-gray-400 mt-3">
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
      <span class="text-sm text-gray-500">{{ page }} / {{ totalPages }}</span>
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
    Cancelled:   'bg-red-50 text-red-700 ring-1 ring-red-200',
    Rescheduled: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    Update:      'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
    'New Event': 'bg-green-50 text-green-700 ring-1 ring-green-200',
  }
  return map[type] || 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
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
