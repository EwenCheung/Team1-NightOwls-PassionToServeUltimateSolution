<template>
    <Header v-if="!loadingUser" />

    <div v-if="loadingUser" class="p-4 text-sm text-ink-soft">
      <LoadingScreen />
    </div>

    <div v-else-if="authError || errorMsg" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
      <StateBlock variant="error" title="We couldn't load announcements" :description="authError || errorMsg" />
    </div>

    <div v-else>
    <div class="mx-auto max-w-7xl px-4 pt-4 md:px-8">
      <PageHero
        eyebrow="Announcements"
        title="News from"
        highlight="the team"
        lede="Updates, reminders and changes for the events you've signed up to."
        accent="brand"
      />
    </div>
    <!-- tabs. "Following" was removed alongside the follow button — with a
         single organisation posting events it would always match All. -->
    <nav class="mx-auto flex max-w-7xl gap-1 rounded-full border-2 border-line/10 bg-white/70 p-1 px-1 backdrop-blur-xl md:px-1 w-fit ml-4 md:ml-8 mb-6" role="tablist">
      <button class="ps-navpill" :class="tab==='all' ? 'ps-navpill-active' : ''"
        :aria-selected="tab==='all'" role="tab" @click="tab='all'">
        <span v-if="tab==='all'" class="h-2 w-2 rounded-full bg-teal-deep" aria-hidden="true"></span>All
      </button>
      <button class="ps-navpill" :class="tab==='mine' ? 'ps-navpill-active' : ''"
        :aria-selected="tab==='mine'" role="tab" @click="tab='mine'">
        <span v-if="tab==='mine'" class="h-2 w-2 rounded-full bg-teal-deep" aria-hidden="true"></span>My Events
      </button>
    </nav>
    <div class="px-12">
      <!-- Cards: centered -->
      <div class="flex justify-center">
        <div class="w-full max-w-7xl">
          <h3 class="mb-2 text-xl">Announcement</h3>
          <!-- the filter results -->
            <div class="mb-2"> 
              <span v-if="events.length > 0">
                <p class="text-sm font-light">Showing {{events.length}} out of {{ totalResults }} announcements — Page {{ currentPage }} of {{totalPages}} ({{ tabLabel }})</p>
              </span>
            </div>
  
              <div v-if="loading" class="py-8 flex justify-center">
                <LoadingScreen />
              </div>
              <div v-else>
                <div v-if="pagedEvents.length === 0" class="text-center py-16">
                  <p class="text-ink-soft text-lg">{{ emptyStateMessage }}</p>
                  <p class="text-ink-soft text-sm mt-2">{{ emptyStateHint }}</p>
                </div>
                <TransitionGroup
                  tag="div"
                  name="fade"
                  appear>
                  <AnnouncementCard
                    v-for="event in pagedEvents"
                    :key="event.id"
                    :title="event.title"
                    :image="event.photo"
                    :organizer="event.organizer"
                    :avatarUrl="event.avatarUrl"
                    :postedAt="event.created_at"
                    :body="event.description"
                    :status="event.type"
                    :unread="event.unread"
                    class="mb-3"
                  />
                </TransitionGroup>
              </div>
    
  
  
              <!-- Pagination controls -->
              <div class="mt-6 mb-6 flex items-center justify-center gap-2">
                  <button
                  class="px-3 py-1 rounded border disabled:opacity-40"
                  :disabled="currentPage === 1"
                  @click="currentPage--"
                  >
                  Prev
                  </button>
  
                  <!-- Page numbers -->
                  <button
                  v-for="p in totalPages"
                  :key="p"
                  class="px-3 py-1 rounded border"
                  :class="p === currentPage 
                      ? 'bg-brand text-white border-brand' 
                      : 'bg-white border-line/20 text-ink-soft'"
                  @click="goTo(p)"
                  >
                  {{ p }}
                  </button>
  
                  <button
                  class="px-3 py-1 rounded border disabled:opacity-40"
                  :disabled="currentPage === totalPages"
                  @click="currentPage++"
                  >
                  Next
                  </button>
              </div>
          </div>
      </div>
      </div>
    </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { apiClient } from '@/utils/api';
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue';
import AnnouncementCard from '@/components/Card/AnnouncementCard.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { markAnnouncementsRead } from '@/composables/useUnreadAnnouncements';

const { loading: loadingUser, error: authError, loadOnce } = useAuth();
onMounted(async () => { try { await loadOnce() } catch {} });

const tab = ref('all');
const totalResults = ref(0);
const events = ref([]);
const perPage = 4;
const currentPage = ref(1);
const totalPages = ref(4);
const loading = ref(false);
const errorMsg = ref('');

const tabLabel = computed(() => {
  switch(tab.value){
    case 'following' : return 'Following';
    case 'mine' : return 'My Events';
    default: return 'All';
  }
})

const emptyStateMessage = computed(() => {
  switch(tab.value){
    case 'following': return 'No announcements from organisers you follow';
    case 'mine': return 'No announcements for your registered events';
    default: return 'No announcements available';
  }
})

const emptyStateHint = computed(() => {
  switch(tab.value){
    case 'following': return 'Follow organisers to see their announcements here';
    case 'mine': return 'Register for events to see their announcements';
    default: return 'Check back later for updates';
  }
})

const ENDPOINT_BY_TAB = {
  all: '/beneficiary/announcements',
  following: '/beneficiary/announcements/following',
  mine: '/beneficiary/announcements/registered',
};

async function getAnnouncements() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const base = ENDPOINT_BY_TAB[tab.value] || ENDPOINT_BY_TAB.all;
    const res = await apiClient.get(`${base}?page=${currentPage.value}&numPerPage=${perPage}`);

    const {
      data = Array.isArray(res) ? res : [],
      totalPages: tp = Array.isArray(res) ? 1 : 1,
      page: apiPage = currentPage.value,
      total: totalRes = Array.isArray(res) ? data.length : res.total,
    } = Array.isArray(res) ? { data: res, totalPages: 1, page: currentPage.value } : res;

    events.value = normalize(data);
    totalPages.value = Math.max(1, Number(tp));
    totalResults.value = Number(totalRes);

    const p = Number(apiPage);
    if (!Number.isNaN(p) && p !== currentPage.value) currentPage.value = p;

    // Fire-and-forget: don't hold the render on the read call.
    markVisibleRead();
  } catch (e) {
    errorMsg.value = e?.message || 'Failed to load announcements';
  } finally {
    loading.value = false;
  }
}

// When tab changes, reset to page 1 and fetch
watch(() => tab.value, async () => {
  currentPage.value = 1;
  await getAnnouncements();
}, { immediate: true });

watch(() => currentPage.value, () => {
  getAnnouncements();
});

function goTo(p) {
  if (p >= 1 && p <= totalPages.value) currentPage.value = p;
}

const pagedEvents = events;

function prettyType(t) {
  switch ((t || '').toLowerCase()) {
    case 'cancelled': return 'Cancelled'
    case 'rescheduled': return 'Rescheduled'
    case 'update': return 'Update'
    case 'new_event': return 'New Event'
    default: return ''
  }
}

function normalize(list) {
  return list.map(r => ({
    id: r.announcement_id ?? r.id,
    title: r.title,
    description: r.description,
    type: prettyType(r.type),
    photo: r.poster || '',
    organizer: r.organizer || r.name || '',
    avatarUrl: r.picture || '',
    created_at: r.created_at,
    // is_read comes from a LEFT JOIN on announcement_reads; absence of a
    // row means unread.
    unread: r.is_read === false,
  }));
}

// Marks everything on the current page read, then refreshes the nav badge.
//
// The `unread` flags on the rendered cards are deliberately NOT cleared —
// the reader should still be able to see which ones were new during this
// visit. They come back read on the next load.
async function markVisibleRead() {
  const unreadIds = events.value.filter(e => e.unread).map(e => e.id);
  if (unreadIds.length === 0) return;
  await markAnnouncementsRead('beneficiary', unreadIds);
}
</script>
<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: scale(1);
}
</style>