<template>
  <Header v-if="!loadingUser"/>
  <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError || errorMsg" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <StateBlock variant="error" :title="t('homePage.errorTitle')" :description="authError || errorMsg">
      <button class="ps-btn ps-btn-primary" @click="loadEvents()">{{ t('homePage.tryAgain') }}</button>
    </StateBlock>
  </div>

  <section v-else class="mx-auto max-w-[1200px] px-4 md:px-6 mt-4">
    <PageHero
      :eyebrow="$t('nav.home')"
      :title="t('homePage.title')"
      :highlight="t('homePage.highlight')"
      :lede="t('homePage.lede')"
      accent="lime"
    >
      <template #actions>
        <!-- Continue Learning is promoted into the hero: it is the single
             highest-value action for a returning beneficiary, and it used to
             sit in a banner that scrolled away above the fold. -->
        <RouterLink
          v-if="continueLearning"
          :to="`/courses/${continueLearning.course_id}`"
          class="ps-card ps-hover-lift group flex max-w-xs items-center gap-4 !rounded-2xl p-4"
        >
          <span class="min-w-0">
            <span class="ps-eyebrow text-teal-deep">{{ $t('home.continueLearning') }}</span>
            <span class="mt-1 block truncate text-sm font-bold text-ink">{{ continueLearning.title }}</span>
          </span>
          <span class="ps-btn-circle shrink-0" aria-hidden="true">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </span>
        </RouterLink>
      </template>
    </PageHero>

    <!-- Prompt to share photos from an event that just finished.
         Without this the uploader is effectively undiscoverable — it lives
         inside an event popup, and nobody navigates back through a calendar
         to reach an event that already happened.
         Only shown for events they haven't already added photos to, so it
         disappears once acted on instead of nagging. -->
    <RouterLink
      v-if="photoPrompt"
      to="/personalcalendar"
      class="ps-card ps-hover-lift mb-6 flex flex-wrap items-center gap-4 p-4"
    >
      <span class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lime-tint text-2xl">
        📷
      </span>
      <span class="min-w-0 flex-1">
        <span class="ps-eyebrow !text-[0.625rem] block">{{ t('homePage.photoWent') }}</span>
        <span class="ps-display block truncate text-lg">{{ photoPrompt.title }}</span>
        <span class="block text-sm text-ink-soft">{{ t('homePage.photoBody') }}</span>
      </span>
      <span class="ps-btn ps-btn-lime !min-h-10 !text-sm">{{ t('homePage.photoCta') }}</span>
    </RouterLink>

    <!-- Filter -->
    <FilterCard class="mb-6" v-model="filters" :tags="ALL_INTEREST_TAGS" :showFollowed="false"/>

    <p v-if="hasFilters && events.length > 0" class="ps-eyebrow mb-5">
      {{ t('homePage.showing', { shown: events.length, total: totalEvents, page: currentPage, pages: totalPages }) }}
    </p>

    <!-- Cards grid -->
    <div 
      v-if="showLoading"
      class="grid gap-6 auto-rows-fr [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]"
    >
      <LoadingScreen/>
    </div>
    <div
      v-else
      
    >
    <TransitionGroup
      tag="div"
      name="fade"
      appear
      class="grid gap-6 auto-rows-fr [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]"
    >
      <EventCard
        v-for="(ev, i) in events"
        :key="ev.id"
        :style="{ transitionDelay: `${Math.min(i, 8) * 45}ms` }"
        :title="ev.title"
        :subheader="ev.subheader"
        :description="ev.description"
        :where="ev.where"
        :tag="ev.tag"
        :interest-tags="ev.interestTags"
        :organizer="ev.organizer"
        :poster="ev.poster"
        :start="ev.start"         
        :end="ev.end"
        :registered="ev.registered"
        :isFavorite="ev.isFavorite"
        :numSignups="ev.numSignups"
        :maxSignups="ev.maxSignups"
        @view="() => openDetails(ev)"
        @toggle-fav="() => toggleFav(ev)"
        class="eventCard"
      />
    </TransitionGroup>
    </div>
    
    <Transition name="fade-backdrop" appear>
      <div v-if="showModal" class="fixed inset-0 z-[99] bg-ink/45 backdrop-blur-sm"></div>
    </Transition>
    <EventDetailsModal
      v-if="showModal"
      :event="selectedEvent"
      :has-overlay-modal="showRegFormModal"
      @close="closeDetails"
      @toggle-fav="() => toggleFav()"
      @toggle-follow="toggleFollow"
      @register="registerEvent"
      @show-registration-form="showRegistrationForm"
    />

    <!-- Registration Form Modal -->
    <Transition name="fade-backdrop" appear>
      <div v-if="showRegFormModal" class="fixed inset-0 z-[110] bg-ink/45 backdrop-blur-sm"></div>
    </Transition>
    <RegistrationFormModal
      v-if="showRegFormModal"
      :event-id="selectedEvent?.id"
      :event-title="selectedEvent?.title"
      :form-id="selectedEvent?.formId"
      :is-unregistering="selectedEvent?.registered"
      @close="closeRegistrationForm"
      @submitted="handleRegistrationSubmitted"
      @unregistered="handleUnregistered"
    />

    <!-- Onboarding Modal Overlay -->
    <Transition name="fade-backdrop" appear>
      <div v-if="showOnboarding" class="fixed inset-0 z-[70] bg-ink/55 backdrop-blur-md"></div>
    </Transition>
    <Onboarding v-if="showOnboarding" @close="showOnboarding = false" />

    <!-- Empty state -->
    <StateBlock
      v-if="!showLoading && events.length === 0"
      class="mt-6"
      :title="t('homePage.emptyTitle')"
      :description="t('homePage.emptyDesc')"
    >
      <button v-if="hasFilters" class="ps-btn ps-btn-lime" @click="clearFilters">
        {{ t('homePage.clearFilters') }}
      </button>
    </StateBlock>

    <!-- Pagination controls -->
    <nav v-if="totalPages > 1" class="mt-8 mb-6 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <button
        class="ps-btn ps-btn-ghost"
        :disabled="currentPage === 1"
        @click="currentPage--"
      >
        Prev
      </button>

      <button
        v-for="p in totalPages"
        :key="p"
        @click="currentPage = p"
        class="ps-btn !min-w-11 !px-3"
        :class="currentPage === p ? 'ps-btn-lime' : 'ps-btn-ghost'"
        :aria-current="currentPage === p ? 'page' : undefined"
      >
        {{ p }}
      </button>

      <button
        class="ps-btn ps-btn-ghost"
        :disabled="currentPage === totalPages || totalPages === 0"
        @click="currentPage++"
      >
        Next
      </button>
    </nav>
    <!-- CBD Confetti Effect -->
    <CbdEffects 
      v-if="showConfetti && confettiCbd" 
      :cbd="confettiCbd"
      @complete="handleConfettiComplete"
    />
  </section>
</template>

<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { apiClient } from '@/utils/api'
import { useAuth } from '@/composables/useAuth'
import { useModalScrollLock } from '@/composables/useModalScrollLock'
import { isProfileComplete } from '@/composables/useProfileCompletion'
import { ALL_INTEREST_TAGS } from '@/constants/interests'

import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import EventCard from '@/components/Card/EventCard.vue'
import FilterCard from '@/components/Card/FilterCard.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import EventDetailsModal from '@/components/Modal/EventDetailsModal.vue'
import RegistrationFormModal from '@/components/Modal/RegistrationFormModal.vue'
import Onboarding from '@/components/Modal/Onboarding.vue'
import CbdEffects from '@/components/Animations/CbdEffects.vue'

const showConfetti = ref(false)
const confettiCbd = ref(null)

const { loading: loadingUser, error: authError, displayName, avatarUrl, loadOnce, refresh } = useAuth()
const route = useRoute()
const { t } = useI18n()

const showOnboarding = ref(false)
const continueLearning = ref(null)

// Right after login, the session cookie set by /auth/verify can lose a
// narrow race against this component's own /auth/me call — the browser
// hasn't necessarily finished committing the Set-Cookie before the next
// fetch() fires, even though /auth/verify was awaited. That shows up as
// a transient 401 here, not a real "not logged in" state (confirmed via
// DevTools: the very next /auth/me call succeeds with correct data).
//
// loadOnce() shares one module-level in-flight promise across every
// caller (including the router guard's own loadOnce() call that runs
// just before this component mounts) — so a retry that calls loadOnce()
// again can just be handed back that same already-rejected promise
// instead of firing a fresh request. refresh() has no such de-dupe, so
// it's used for the retry attempt specifically.
async function loadOnceWithRetry() {
  try {
    await loadOnce();
  } catch (e) {
    if (e?.code === 401) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await refresh();
    } else {
      throw e;
    }
  }
}

onMounted(async () => {
  try {
    await loadOnceWithRetry();
    const isNewUser = route.query.isNew === 'True'

    if (isNewUser) {
      showOnboarding.value = true;
    } else {
      await checkCredentials();
    }
  } catch (e) {
    console.error('Failed to check user profile:', e);
    showOnboarding.value = true;
  } finally {
    loadEvents();
  }
  loadContinueLearning();
  loadPhotoPrompt();
})

// The most recent event they attended and haven't added photos to yet.
// Best-effort, same as the courses widget: if this fails the prompt just
// doesn't appear, which is a far better outcome than breaking Home.
const photoPrompt = ref(null);
async function loadPhotoPrompt() {
  try {
    const res = await apiClient.get('/beneficiary/events/recent-attended');
    photoPrompt.value =
      (res?.events || []).find((e) => (e.my_photo_count ?? 0) === 0) || null;
  } catch {
    photoPrompt.value = null;
  }
}

// Best-effort — the courses widget shouldn't block or break the rest of
// Home if this fails (e.g. courses feature not migrated on this DB yet).
async function loadContinueLearning() {
  try {
    const res = await apiClient.get('/beneficiary/courses')
    for (const track of res.tracks || []) {
      const found = track.courses.find((c) => c.status === 'available')
      if (found) {
        continueLearning.value = found
        return
      }
    }
  } catch (e) {
    console.warn('Continue Learning widget unavailable:', e)
  }
}

const showLoading = ref(true);
const showModal = ref(false);
const showRegFormModal = ref(false);
const selectedEvent = ref(null);
const errorMsg = ref('');

const events = ref([]);
const currentPage = ref(1);
const totalPages = ref(1);
const totalEvents = ref(0);
const perPage = 6;


const filters = ref({
  query: '',
  startDate: '',
  endDate: '',
  tags: [],         
  followedOnly: false,
})

const hasFilters = computed(() =>
  !!(filters.value.query ||
    filters.value.startDate ||
    filters.value.endDate ||
    filters.value.followedOnly ||
    (Array.isArray(filters.value.tags) && filters.value.tags.length))
);

let filterTimer = null;

function clearFilters() {
  filters.value = { query: '', startDate: '', endDate: '', tags: [], followedOnly: false };
}

async function checkCredentials(){
    const userProfile = await apiClient.get('/auth/me');
    showOnboarding.value = !isProfileComplete(userProfile);
}

async function loadEvents({ silent = false } = {}) {
  if (!silent) showLoading.value = true;
  errorMsg.value = '';
  try {
    const baseQuery = new URLSearchParams({
      page: String(currentPage.value),
      numPerPage: String(perPage),
    });

    let url = `/beneficiary/events?${baseQuery}`;

    if (hasFilters.value) {
      if (filters.value.query) baseQuery.set('searchWord', filters.value.query);
      if (filters.value.startDate) baseQuery.set('startDate', filters.value.startDate);
      if (filters.value.endDate) baseQuery.set('endDate', filters.value.endDate);
      if (filters.value.followedOnly) baseQuery.set('filterByFollows', 'true');
      if (Array.isArray(filters.value.tags)) {
        filters.value.tags.forEach(tag => {
          baseQuery.append('interestTags', tag);
        });
      }
      url = `/beneficiary/events/filtered?${baseQuery}`;
    }

    const res = await apiClient.get(url);
    const data = res?.data ?? [];

    events.value = data.map(normalizeEventFromBackend);
    currentPage.value = Number(res.page ?? 1);
    totalPages.value = Math.max(1, Number(res.totalPages ?? 1));
    totalEvents.value = Math.max(0, Number(res.total ?? 0));

  } catch (e) {
    console.error('Failed to load events:', e);
    errorMsg.value = e?.message || 'Failed to load events';
  } finally {
    if (!silent) showLoading.value = false;
  }
}

watch(currentPage, () => {
  if (currentPage.value > totalPages.value) {
    currentPage.value = totalPages.value;
    return;
  }
  loadEvents();
});

watch(
  filters,
  () => {
    clearTimeout(filterTimer)
    filterTimer = setTimeout(() => {
      if (currentPage.value !== 1) {
        currentPage.value = 1
      } else {
        loadEvents({ silent: true })
      }
    }, 0)
  },
  { deep: true }
)

function normalizeEventFromBackend(row) {
  return {
    id: row.event_id ?? row.id,
    operator_id: row.operator_id,
    title: row.title,
    subheader: row.subheader,
    description: row.description,
    where: row.location,
    tag: row.cbd ?? row.tag,
    category: row.category,
    interestTags: row.interest_tags,
    organizer: row.name,
    start: row.start_ts,
    end: row.end_ts,
    poster: row.poster,
    // Presence check, not truthiness: the backend returns the joined
    // `fl.beneficiary_id`, so a beneficiary whose id is 0 (the dev-bypass
    // user) would read as "not following" under `!!`. Using `followed_at`
    // is safer still — it's a timestamp, so it's never falsy when present.
    isFollowingOrganizer: row.followed_at != null || row.followed_beneficiary_id != null,
    isFavorite: !!row.favourited_at,
    registered: !!row.registered_at,
    numSignups: row.num_signups,
    maxSignups: row.max_signups ?? 100,
    formId: row.form_id
  };
}

function openDetails(ev) {
  selectedEvent.value = ev;
  showModal.value = true;
}

function closeDetails() {
  showModal.value = false;
  selectedEvent.value = null;
}

function showRegistrationForm() {
  showRegFormModal.value = true;
}

function closeRegistrationForm() {
  showRegFormModal.value = false;
}

async function handleRegistrationSubmitted() {
  const eventId = selectedEvent.value?.id;
  const tag = selectedEvent.value?.tag;

  if (selectedEvent.value) {
    // Refetch events to get updated counts and registration status
    await loadEvents({ silent: true });

    // Update selectedEvent to the refreshed data
    const updatedEvent = events.value.find(e => e.id === eventId);
    if (updatedEvent) {
      selectedEvent.value = updatedEvent;
    }

    // Show confetti if there's a CBD tag
    if (tag) {
      confettiCbd.value = tag;
      showConfetti.value = true;
    }
  }

  closeRegistrationForm();
}

async function handleUnregistered() {
  const eventId = selectedEvent.value?.id;

  if (selectedEvent.value) {
    // Refetch events to get updated counts and registration status
    await loadEvents({ silent: true });

    // Update selectedEvent to the refreshed data
    const updatedEvent = events.value.find(e => e.id === eventId);
    if (updatedEvent) {
      selectedEvent.value = updatedEvent;
    }
  }

  closeRegistrationForm();
}


async function toggleFav(ev = selectedEvent.value) {
  if (!ev) return;
  ev.isFavorite = !ev.isFavorite
  try {
    if (ev.isFavorite)
      await apiClient.post('/beneficiary/events/favourite', { eventID: ev.id })
    else
      await apiClient.delete('/beneficiary/events/unfavourite', { eventID: ev.id })
  } catch (e) {
    console.error('Failed to toggle favourite:', e)
    ev.isFavorite = !ev.isFavorite
  }
}

async function toggleFollow() {
  if (!selectedEvent.value) return;

  const wasFollowing = !!selectedEvent.value.isFollowingOrganizer;
  const operatorIdNum = Number(selectedEvent.value.operator_id);

  if (!Number.isFinite(operatorIdNum) || operatorIdNum <= 0) {
    console.error('Bad operator id', { operatorIdNum, ev: selectedEvent.value });
    return;
  }

  selectedEvent.value.isFollowingOrganizer = !wasFollowing;

  try {
    if (wasFollowing) {
      await apiClient.delete('/beneficiary/follows/unfollow', { operatorID: operatorIdNum });
    } else {
      await apiClient.post('/beneficiary/follows/follow', { operatorID: operatorIdNum });
    }
    events.value.forEach(ev => {
      if (ev.operator_id === operatorIdNum) {
        ev.isFollowingOrganizer = !wasFollowing;
      }
    });
    
  } catch (e) {
    selectedEvent.value.isFollowingOrganizer = wasFollowing;
    console.error('Failed to toggle follow', e);
  }
}

async function registerEvent(ev = selectedEvent.value) {
  if (!ev || ev.registering) return;
  ev.registering = true;
  const target = !ev.registered;
  const wasRegistered = ev.registered;
  const eventId = ev.id;
  try {
    if (target) {
      await apiClient.post('/beneficiary/events/registration', { eventID: ev.id });
    } else {
      await apiClient.delete('/beneficiary/events/unregistration', { eventID: ev.id });
    }

    // Refetch events to get updated counts and registration status
    await loadEvents({ silent: true });

    // Update selectedEvent to the refreshed data
    const updatedEvent = events.value.find(e => e.id === eventId);
    if (updatedEvent) {
      selectedEvent.value = updatedEvent;
    }

    if (target && !wasRegistered && ev.tag) {
      confettiCbd.value = ev.tag;
      showConfetti.value = true;
    }
  } catch (e) {
    console.error('Failed to register event:', e);
  } finally {
    ev.registering = false;
  }
}

function handleConfettiComplete() {
  showConfetti.value = false;
  confettiCbd.value = null;
}

const isAnyModalOpen = computed(() => showModal.value || showRegFormModal.value || showOnboarding.value);
useModalScrollLock(isAnyModalOpen);

</script>

<style>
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

/* Transition for backdrop fade in/out */
.fade-backdrop-enter-active,
.fade-backdrop-leave-active {
  transition: opacity 0.4s ease;
}

.fade-backdrop-enter-from,
.fade-backdrop-leave-to {
  opacity: 0;
}

.fade-backdrop-enter-to,
.fade-backdrop-leave-from {
  opacity: 1;
}
</style>