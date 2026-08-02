<template>
  <Header v-if="!loadingUser" />
  <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError || errorMsg" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <StateBlock variant="error" title="We couldn't load your events" :description="authError || errorMsg" />
  </div>

  <section v-else class="mx-auto max-w-[1200px] px-4 md:px-6 mt-4 mb-6">
    <PageHero
      eyebrow="Organiser"
      title="Every event,"
      highlight="one board"
      lede="Create an event, then track its logistics, sign-ups and volunteers from a single place instead of chasing threads across inboxes."
      accent="brand"
    />
    <FilterCard class="mb-6 w-full" v-model="filters"
    :showStatusDropdown="true" :showNewEvent="true"
    :showTags="false" :showFollowed="false"
    @new-event="openNewEventForm"
    @customise-form="openCustomiseForm"/>

    <p v-if="hasFilters && events.length > 0" class="ps-eyebrow mb-5">
      Showing {{ events.length }} of {{ totalEvents }} — page {{ currentPage }} of {{ totalPages }}
    </p>

    <div v-if="showLoading" class="grid gap-6 auto-rows-fr [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
      <LoadingScreen/>
    </div>
    <div v-else>
      <TransitionGroup
        tag="div"
        name="fade"
        appear
        class="grid gap-6 auto-rows-fr [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]"
      >
        <EventCard
          v-for="ev in events"
          :key="ev.id"
          :event="ev"
          :title="ev.title"
          :subheader="ev.subheader"
          :description="ev.description"
          :where="ev.where"
          :tag="ev.tag"
          :organizer="ev.organizer"
          :poster="ev.poster"
          :start="ev.start"
          :end="ev.end"
          :registered="ev.registered"
          :isFavorite="ev.isFavorite"
          :favoriteCount="ev.favoriteCount"
          :clubregistered="ev.clubregistered ?? true"
          :registeredCount="ev.registeredCount ?? 0"
          :numSignups="ev.numSignups ?? 0"
          :maxSignups="ev.maxSignups ?? 100"
          :student="ev.student ?? false"
        />
      </TransitionGroup>
    </div>

    <NewEventForm
      v-if="showNewEventModal"
      @close="showNewEventModal = false"
      @created="handleEventCreated"
      @customForm="openCustomiseForm"
      :organizer="displayName"
      />
    <CustomiseForm
      v-if="showCustomiseFormModal && selectedEvent"
      @close="showConfirmModal = true"
      @saved="showCustomiseFormModal = false; showConfirmModal = false"
      :eventData="selectedEvent"
    />
    <ConfirmUnregisterModal
        :visible="showConfirmModal"
        title="Confirm No Custom Form"
        :message="`Are you sure you do not want a custom form? You cannot add one after the event has been created.`"
        confirmText="Yes"
        cancelText="No"
        @confirm="showCustomiseFormModal = false; showConfirmModal = false"
        @cancel="showConfirmModal = false"
    />
    <Transition name="fade-backdrop" appear>
      <div v-if="showNewEventModal || showCustomiseFormModal" class="fixed inset-0 z-51 bg-ink/45 backdrop-blur-sm"></div>
    </Transition>

    <StateBlock v-if="!showLoading && events.length === 0" class="mt-6"
      title="No events match your filters"
      description="Try clearing the status filter or widening the date range to see everything you've created." />

    <nav v-if="totalPages > 1" class="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      <button class="ps-btn ps-btn-ghost"
          :disabled="currentPage === 1" @click="currentPage--">Prev</button>
      <button v-for="p in totalPages" :key="p" @click="currentPage = p"
          class="ps-btn !min-w-11 !px-3"
          :class="currentPage === p ? 'ps-btn-lime' : 'ps-btn-ghost'"
          :aria-current="currentPage === p ? 'page' : undefined">
          {{ p }}
      </button>
      <button class="ps-btn ps-btn-ghost"
          :disabled="currentPage === totalPages || totalPages === 0" @click="currentPage++">Next</button>
    </nav>
  </section>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useModalScrollLock } from '@/composables/useModalScrollLock';
import { apiClient } from '@/utils/api';
import LoadingScreen from '@/components/LoadingScreen.vue';
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue';
import FilterCard from '@/components/Card/FilterCard.vue';
import EventCard from '@/components/Card/EventCard.vue';
import NewEventForm from '@/components/Modal/NewEventForm.vue';
import CustomiseForm from '@/components/Modal/CustomiseForm.vue';
import ConfirmUnregisterModal from '@/components/Modal/ConfirmUnregisterModal.vue';

const { loading: loadingUser, error: authError, displayName, loadOnce } = useAuth();
const showLoading = ref(false);
const errorMsg = ref('');

let filterTimer = null;

onMounted(async () => {
  try { await loadOnce(); } catch (e) { console.log("Failed to load user data:", e); }
  finally { loadEvents(); }
});

const showNewEventModal = ref(false);
const showCustomiseFormModal = ref(false);
const selectedEvent = ref(null)
const showConfirmModal = ref(false)

const events = ref([]);
const currentPage = ref(1);
const totalPages = ref(1);
const totalEvents = ref(0);
const perPage = 6;

const filters = ref({ query: '', startDate: '', endDate: '', status: '' });

const hasFilters = computed(() =>
  !!(filters.value.query || filters.value.startDate || filters.value.endDate ||
     (filters.value.status && filters.value.status !== 'All'))
);

watch(filters, () => {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(() => {
    if (currentPage.value !== 1) currentPage.value = 1;
    else loadEvents();
  }, 0);
}, { deep: true });

watch(currentPage, () => {
  if (currentPage.value > totalPages.value) { currentPage.value = totalPages.value; return; }
  loadEvents();
});

function openNewEventForm() { showNewEventModal.value = true; }

function openCustomiseForm(eventData) {
  selectedEvent.value = eventData;
  nextTick(() => { showCustomiseFormModal.value = true; });
}

function handleEventCreated() { showNewEventModal.value = false; loadEvents(); }

async function loadEvents() {
  showLoading.value = true;
  errorMsg.value = '';
  try {
    const baseQuery = new URLSearchParams({ page: String(currentPage.value), numPerPage: String(perPage) });
    let url = '';
    if (hasFilters.value) {
      if (filters.value.query) baseQuery.set('searchterm', filters.value.query);
      if (filters.value.startDate) baseQuery.set('start_ts', new Date(`${filters.value.startDate}T00:00:00`).toISOString());
      if (filters.value.endDate) baseQuery.set('end_ts', new Date(`${filters.value.endDate}T23:59:59`).toISOString());
      if (filters.value.status && filters.value.status !== 'All') baseQuery.set('status', filters.value.status);
      url = `/operator/events/byOperator/filtered?${baseQuery}`;
    } else {
      url = `/operator/events/byOperator?${baseQuery}`;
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
    showLoading.value = false;
  }
}

function normalizeEventFromBackend(row) {
  return {
    id: row.event_id ?? row.id,
    title: row.title, subheader: row.subheader, description: row.description,
    where: row.location, tag: row.status, organizer: row.name, poster: row.poster,
    start: row.start_ts, end: row.end_ts,
    registered: !!row.registered_at, isFavorite: !!row.favourited_at,
    favoriteCount: row.num_favourites, registeredCount: row.num_signups,
    numSignups: row.num_signups, maxSignups: row.max_signups ?? 100
  };
}

const isAnyModalOpen = computed(() => showNewEventModal.value || showCustomiseFormModal.value);
useModalScrollLock(isAnyModalOpen);
</script>
<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: scale(0.95); }
.fade-enter-to, .fade-leave-from { opacity: 1; transform: scale(1); }
.fade-backdrop-enter-active, .fade-backdrop-leave-active { transition: opacity 0.4s ease; }
.fade-backdrop-enter-from, .fade-backdrop-leave-to { opacity: 0; }
.fade-backdrop-enter-to, .fade-backdrop-leave-from { opacity: 1; }
</style>
