<template>
  <div class="min-h-screen bg-canvas">
    <PublicNav />
    <main class="max-w-5xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="What's on"
        title="Events and courses with"
        highlight="our community"
        lede="Distribution days, wellness sessions and skill-enhancement programmes. Come along, or help run one — you choose on the event itself."
        accent="brand"
      />

      <StateBlock v-if="loading" variant="loading" title="Loading events" />
      <StateBlock v-else-if="error" variant="error" title="We couldn't load events" :description="error" />

      <template v-else>
        <!-- One list, two ways in. The filter exists because merging the old
             volunteer-only page into this one would otherwise have cost
             volunteers their ability to see, at a glance, which events still
             need help. -->
        <div class="mb-5 flex flex-wrap items-center gap-2">
          <button
            v-for="f in FILTERS"
            :key="f.key"
            @click="activeFilter = f.key"
            :class="['ps-navpill', activeFilter === f.key ? 'ps-navpill-active' : '']"
            :aria-pressed="activeFilter === f.key"
          >
            <span v-if="activeFilter === f.key" class="h-2 w-2 shrink-0 rounded-full bg-teal-deep" aria-hidden="true"></span>
            {{ f.label }}
            <span class="ml-0.5 text-xs font-bold opacity-60">{{ countFor(f.key) }}</span>
          </button>
        </div>

        <StateBlock v-if="visibleEvents.length === 0"
          :title="activeFilter === 'volunteering' ? 'No events need volunteers right now' : 'No upcoming events'"
          description="Check back soon — new events are posted regularly." />

        <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <RouterLink
            v-for="ev in visibleEvents"
            :key="ev.event_id"
            :to="`/events/${ev.event_id}`"
            class="ps-card ps-hover-lift flex flex-col overflow-hidden"
          >
            <!-- The poster band is always here, image or not. Rendering it
                 only when there's a poster made cards in the same grid row
                 disagree on structure: the row stretches to the tallest card,
                 so a posterless one padded out its text block with 10rem of
                 empty space. A placeholder costs the same height and says
                 something. -->
            <div class="h-40 w-full shrink-0 border-b-2 border-line">
              <img v-if="ev.poster" :src="ev.poster" alt="" class="h-full w-full object-cover" />
              <div v-else class="ps-dots grid h-full w-full place-items-center bg-brand-tint">
                <span class="ps-display px-4 text-center text-lg text-brand-deep">
                  {{ ev.category ? formatCategory(ev.category) : 'Passion to Serve' }}
                </span>
              </div>
            </div>
            <div class="flex flex-1 flex-col p-4">
              <p class="ps-eyebrow mb-2 text-teal-deep">{{ ev.name }}</p>
              <h2 class="ps-display mb-2 line-clamp-2 text-xl">{{ ev.title }}</h2>
              <p class="text-xs text-ink-soft">
                {{ formatDate(ev.start_ts) }}
                <span v-if="ev.location"> · {{ ev.location }}</span>
              </p>
              <span
                v-if="needsVolunteers.has(ev.event_id)"
                class="mt-3 w-fit rounded-full border-2 border-line bg-lime px-2.5 py-0.5 text-[0.6875rem] font-bold text-ink"
              >
                Volunteers needed
              </span>
            </div>
          </RouterLink>
        </div>
      </template>
    </main>

    <PublicFooter />
  </div>
</template>

<script setup>
import { SG_TZ } from '@/utils/datetime'
import { ref, computed, onMounted } from 'vue'
import PublicNav from "@/components/Public/PublicNav.vue"
import PublicFooter from '@/components/Public/PublicFooter.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import { apiClient } from '@/utils/api'

const FILTERS = [
  { key: 'all', label: 'Everything' },
  { key: 'volunteering', label: 'Needs volunteers' },
]

const events = ref([])
const needsVolunteers = ref(new Set())
const activeFilter = ref('all')
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    // Two calls, in parallel, deliberately. The events list doesn't carry
    // max_volunteers, and the volunteer-opportunities endpoint is exactly
    // "published events that still take volunteers" — so it doubles as the
    // set of ids to flag. Cheaper than widening a query shared with the
    // logged-in member pages, and it can't regress them.
    const [listRes, volunteerRes] = await Promise.all([
      // numPerPage is required: the endpoint defaults it to 6, which showed
      // 6 of 28 events and read as a visibility bug rather than paging.
      apiClient.get('/public/events?page=1&numPerPage=50'),
      apiClient.get('/public/events/volunteer-opportunities').catch(() => []),
    ])
    events.value = listRes.data || []
    needsVolunteers.value = new Set((volunteerRes || []).map((e) => e.event_id))
  } catch (e) {
    error.value = e.message || 'Failed to load events.'
  } finally {
    loading.value = false
  }
})

const visibleEvents = computed(() =>
  activeFilter.value === 'volunteering'
    ? events.value.filter((e) => needsVolunteers.value.has(e.event_id))
    : events.value
)

function countFor(key) {
  return key === 'volunteering'
    ? events.value.filter((e) => needsVolunteers.value.has(e.event_id)).length
    : events.value.length
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: SG_TZ
  })
}

// Same shape as PublicEventDetail's, so a card and the page it opens agree.
function formatCategory(c) {
  return c.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}
</script>
