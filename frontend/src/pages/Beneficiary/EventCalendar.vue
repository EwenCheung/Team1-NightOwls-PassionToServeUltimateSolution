<template>
  <Header v-if="!loadingUser" />

  <div
    v-if="loadingUser"
    class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 text-ink-soft"
  >
    <LoadingScreen />
  </div>

  <div
    v-else-if="authError"
    class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 text-coral-deep"
  >
    {{ authError }}
  </div>

  <div
    v-else-if="errorMsg"
    class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 text-coral-deep"
  >
    {{ errorMsg }}
  </div>

  <main class="flex-1 flex flex-col px-2 pt-6 sm:px-6 lg:px-40 relative">
    <PageHero
      eyebrow="Events"
      title="Every event,"
      highlight="one month at a time"
      lede="See what's coming up across all programmes, then open any day to sign up."
      accent="teal"
    />
    <PageTabs :tabs="calendarTabs" />

    <FilterCard class="mb-6 w-full" v-model="filters" :tags="ALL_INTEREST_TAGS" :showDates="false" :showFollowed="false" />
  </main>

  <!-- Export gives you the events *you* signed up for, not everything on this
       browse calendar — nobody wants the whole public listing in their phone. -->
  <Calendar
    :events="filteredEvents"
    :can-add="false"
    :can-add-export="true"
    :month-view-label="t('calendar.calendarView')"
    @view-event="openEventDetails"
    @day-events="openDayEvents"
    @next-month="nextMonth"
    @prev-month="prevMonth"
    :currentDate="now"

  />

  <Transition name="fade-backdrop" appear>

    <div v-if="selectedEvent" class="fixed inset-0 z-[99] flex items-start justify-center overflow-y-auto bg-ink/45 px-4 py-6 backdrop-blur-sm sm:items-center"
    @click="closeEventDetails">
      <div class="ps-card relative max-h-[calc(100vh-3rem)] w-full max-w-lg overflow-y-auto p-6"
      @click.stop>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-2xl font-bold">{{ selectedEvent.title }}</h2>
          <button @click="closeEventDetails" class="text-ink-soft hover:text-black">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <span 
          class="inline-block px-3 py-1 rounded-full text-sm font-semibold mb-4"
          :class="colorMap[selectedEvent.color]"
        >
          {{  (selectedEvent.color || '').toUpperCase()  }}
        </span>
  
        <div class="space-y-2 text-base text-ink-soft">
          <div><strong>Description:</strong> {{ selectedEvent.description }}</div>
          <div><strong>Start:</strong> {{ formatDate(selectedEvent.startDate) }} {{ selectedEvent.startTime }}</div>
          <div><strong>End:</strong> {{ formatDate(selectedEvent.endDate) }} {{ selectedEvent.endTime }}</div>
          <div><strong>Location:</strong> {{ selectedEvent.location }}</div>
        </div>

        <!-- Participants + join/leave -->
        <div class="mt-5 pt-4 border-t flex items-center justify-between gap-3 flex-wrap">
          <span class="inline-flex items-center gap-2 text-base text-ink-soft">
            <svg class="h-5 w-5 text-ink-soft" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
            </svg>
            {{ selectedEvent.numSignups }}<span v-if="selectedEvent.maxSignups"> / {{ selectedEvent.maxSignups }}</span>
            {{ t('events.joined') }}
          </span>

          <!-- Photo consent, asked at the point of joining rather than
               buried in a profile setting. Unticked by default: appearing on
               a public page has to be agreed to, not assumed. Worded in
               plain language because many readers are using their second
               language. -->
          <label
            v-if="!selectedEvent.registered"
            class="mb-3 flex w-full cursor-pointer items-start gap-3 rounded-lg border border-line/20 bg-canvas p-3"
          >
            <input
              type="checkbox"
              v-model="photoConsent"
              class="mt-0.5 h-5 w-5 shrink-0 rounded border-line/30"
            />
            <span class="text-sm leading-6 text-ink-soft">
              {{ t('events.photoConsent') }}
            </span>
          </label>

          <button
            v-if="!selectedEvent.registered"
            @click="joinEvent"
            :disabled="joining || isFull(selectedEvent)"
            class="min-h-[48px] px-5 rounded-lg bg-brand text-white text-base font-medium hover:bg-brand-deep disabled:opacity-50"
          >
            {{ joining ? t('events.joining') : (isFull(selectedEvent) ? t('events.full') : t('events.join')) }}
          </button>
          <button
            v-else
            @click="leaveEvent"
            :disabled="joining"
            class="min-h-[48px] px-5 rounded-lg border border-line/20 text-base font-medium text-ink-soft hover:bg-canvas disabled:opacity-50"
          >
            {{ joining ? t('events.leaving') : t('events.leave') }}
          </button>
        </div>

        <p v-if="selectedEvent.registered && !selectedEvent.hasEnded" class="mt-2 text-base text-lime-deep font-medium">
          ✓ {{ t('events.youAreGoing') }}
        </p>
        <p v-if="joinError" class="mt-2 text-base text-coral-deep">{{ joinError }}</p>

        <!-- Keep the photo destination visible in every event dialog. The
             backend eligibility rule is unchanged; ineligible states now
             explain when and where upload becomes available. -->
        <section class="mt-5 border-t-2 border-line/12 pt-5">
          <EventPhotoUpload
            v-if="selectedEvent.registered && selectedEvent.hasEnded"
            :event-id="selectedEvent.id"
            role="beneficiary"
          />
          <div v-else class="rounded-2xl bg-canvas-deep/60 p-4">
            <p class="ps-eyebrow">Event photos</p>
            <p v-if="!selectedEvent.registered" class="mt-1 text-sm leading-6 text-ink-soft">
              Join this event to share photos after it has ended.
            </p>
            <p v-else class="mt-1 text-sm leading-6 text-ink-soft">
              You are registered. Photo upload will appear here after the event ends.
            </p>
          </div>
        </section>
      </div>
    </div>
  </Transition>

  <Transition name="fade-backdrop" appear>
    <div v-if="dayEvents.length > 0" class="fixed inset-0 bg-ink/45 backdrop-blur-sm flex items-center justify-center z-51"
    @click="closeDayEvents">
      <div class="ps-card relative mx-4 flex max-h-[70vh] w-full max-w-xs flex-col p-4 sm:mx-auto sm:max-w-sm sm:p-6 md:max-w-md"
      @click.stop>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-bold">Events on {{ formatDate(openDayDate) }}</h2>
          <button @click="closeDayEvents" class="text-ink-soft hover:text-black">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <ul class="space-y-2 overflow-y-scroll pr-2 flex-1">
          <li
            v-for="event in dayEvents"
            :key="event.id"
            class="p-3 rounded cursor-pointer hover:scale-102 flex items-center justify-between"
            @click="openEventDetails(event)"
            :class="colorMap[event.color]"
          >
            <div class="flex items-center space-x-2">
              <span class="w-2 h-2 rounded-full flex-shrink-0"
                    :class="colorMap[event.color]"
              ></span>
              <div>
                <p class="font-medium">{{ event.startTime }} - {{ event.endTime }} | {{ event.title }}</p>
                <p class="text-sm">{{ event.location }}</p>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import { useModalScrollLock } from '@/composables/useModalScrollLock';
import { useI18n } from 'vue-i18n';
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue';
import FilterCard from '@/components/Card/FilterCard.vue';
import Calendar from '@/components/Calendar/Calendar.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import PageTabs from '@/components/PageTabs.vue';
import EventPhotoUpload from '@/components/Blog/EventPhotoUpload.vue';
import { ALL_INTEREST_TAGS } from '@/constants/interests';

const { loading: loadingUser, error: authError, loadOnce, refresh } = useAuth();
const { t } = useI18n();

const calendarTabs = computed(() => [
  { label: t('tabs.allEvents'), href: '/eventcalendar' },
  { label: t('tabs.myCalendar'), href: '/personalcalendar' },
]);

// ── Join / leave from the calendar's event modal ───────────────────────
const joining = ref(false);
const joinError = ref('');
// Per event, not a global profile setting: someone may be happy to appear in
// photos from a cooking session and not from a health screening.
const photoConsent = ref(false);

function isFull(ev) {
  return ev.maxSignups != null && ev.numSignups >= ev.maxSignups;
}

// Applies a signup delta to both the modal and the underlying list, so the
// count updates everywhere without refetching the whole month.
function applyRegistration(eventId, { registered, delta }) {
  const patch = (ev) => {
    if (ev.id !== eventId) return ev;
    return { ...ev, registered, numSignups: Math.max(0, (ev.numSignups ?? 0) + delta) };
  };
  allEvents.value = allEvents.value.map(patch);
  if (selectedEvent.value?.id === eventId) selectedEvent.value = patch(selectedEvent.value);
  dayEvents.value = dayEvents.value.map(patch);
}

async function joinEvent() {
  if (!selectedEvent.value || joining.value) return;
  joining.value = true;
  joinError.value = '';
  const eventId = selectedEvent.value.id;
  try {
    await apiClient.post('/beneficiary/events/registration', {
      eventID: eventId,
      photoConsent: photoConsent.value,
    });
    applyRegistration(eventId, { registered: true, delta: 1 });
    // Reset for the next event they join. Consent is given per event, not
    // once for everything — someone may be happy to appear in photos from a
    // cooking session and not from a health screening.
    photoConsent.value = false;
  } catch (e) {
    joinError.value = e?.message || 'Could not join this event.';
  } finally {
    joining.value = false;
  }
}

async function leaveEvent() {
  if (!selectedEvent.value || joining.value) return;
  joining.value = true;
  joinError.value = '';
  const eventId = selectedEvent.value.id;
  try {
    await apiClient.delete('/beneficiary/events/unregistration', { eventID: eventId });
    applyRegistration(eventId, { registered: false, delta: -1 });
  } catch (e) {
    joinError.value = e?.message || 'Could not leave this event.';
  } finally {
    joining.value = false;
  }
}

const allEvents = ref([]);
const filters = ref({ query: '', tags: [], startDate:'', endDate:'', followedOnly:false });
const selectedEvent = ref(null);
const openDayDate = ref(null);
const loading = ref(false);
const errorMsg = ref('');
const followedClubs = ref([])
const now = ref(new Date())
const year = ref(2025)
const month = ref(1)

const props = defineProps({
  closeOnEsc: { type: Boolean, default: true },
})

async function getEventCalendarByMonth(year, month){
  return apiClient.get(`/beneficiary/events/calendar?month=${month}&year=${year}`);
}

async function nextMonth() {
  const newDate = new Date(now.value)
  newDate.setMonth(now.value.getMonth() + 1)
  now.value = newDate
  month.value = now.value.getMonth() + 1;
  year.value = now.value.getFullYear();
  const events = await getEventCalendarByMonth(year.value, month.value)
  normaliseEvents(events)
}

async function prevMonth() {
  const newDate = new Date(now.value)
  newDate.setMonth(now.value.getMonth() - 1)
  now.value = newDate
  month.value = now.value.getMonth() + 1;
  year.value = now.value.getFullYear();
  const events = await getEventCalendarByMonth(year.value, month.value)
  normaliseEvents(events)
}

function normaliseEvents(events){
  allEvents.value = events.map(e => {
    // Parse UTC timestamps and convert to local time
    const start = new Date(e.start_ts);
    const end = new Date(e.end_ts);

    const pad = (n) => String(n).padStart(2, '0');
    const toDate = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const toTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

    return {
      id: e.event_id,
      title: e.title,
      description: e.description,
      location: e.location,
      startDate: toDate(start),
      endDate: toDate(end),
      startTime: toTime(start),
      endTime: toTime(end),
      // Photo uploads only make sense once the event is over.
      hasEnded: end < new Date(),
      color: e.interest_tags?.[0],
      operator_id: e.operator_id,
      numSignups: e.num_signups ?? 0,
      maxSignups: e.max_signups,
      // registered_at is a timestamp, so a presence check is safe even for
      // beneficiary_id 0 (the dev-bypass user), where `!!` would be false.
      registered: e.registered_at != null,
    };
  });
}

// Right after login the session cookie can lose a narrow race against
// this call (browser hasn't committed Set-Cookie yet) — shows up as a
// transient 401, not a real logged-out state. Same race documented in
// Home.vue's loadOnceWithRetry; refresh() (not loadOnce()) is used for
// the retry since loadOnce() shares one in-flight promise across every
// caller, including the router guard's own call moments earlier.
async function loadOnceWithRetry() {
  try {
    await loadOnce();
  } catch (e) {
    if (e?.code !== 401) throw e;
    await new Promise((resolve) => setTimeout(resolve, 300));
    await refresh();
  }
}

onMounted(async () => {
  errorMsg.value = '';
  loading.value = true;
  now.value = new Date();
  year.value = now.value.getFullYear();
  month.value = now.value.getMonth() + 1;
  try {
    await loadOnceWithRetry();
    const events = await getEventCalendarByMonth(year.value, month.value);
    normaliseEvents(events)
    followedClubs.value = await getFollowedClubs()
  } catch (err) {
    console.error('Failed to load events:', err);
    errorMsg.value = err?.message || 'Failed to load events';
  } finally {
    loading.value = false;
  }
});

const colorMap = {};

async function getFollowedClubs(){
  const res = await apiClient.get(`/beneficiary/profPg/followedOperators`);
  return res.map(f => f.operator_id)
}

const filteredEvents = computed(() => {
  return allEvents.value.filter(e => {
    if(filters.value.tags.length && !filters.value.tags.includes(e.color)) return false;
    if(filters.value.query && !e.title.toLowerCase().includes(filters.value.query.toLowerCase())) return false;
    if(filters.value.followedOnly && !followedClubs.value.includes(e.operator_id) ) return false;
    return true;
  });
});

const dayEvents = computed(() => {
  if(!openDayDate.value) return [];
  const dateStr = openDayDate.value.toLocaleDateString('en-CA');
  return filteredEvents.value.filter(e => e.startDate <= dateStr && e.endDate >= dateStr)
                           .sort((a,b) => a.startTime.localeCompare(b.startTime));
});

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-CA', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

function openEventDetails(event){ selectedEvent.value = event; }
function closeEventDetails(){ selectedEvent.value = null; }
function openDayEvents(date){ openDayDate.value = date; }
function closeDayEvents(){ openDayDate.value = null; }
function trapEsc(e) {
  if (e.key === 'Escape' && props.closeOnEsc) {
    if (selectedEvent.value) {
      closeEventDetails();
    } else if (openDayDate.value) {
      closeDayEvents();
    }
  }
}
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))

const isAnyModalOpen = computed(() => !!selectedEvent.value || !!openDayDate.value);
useModalScrollLock(isAnyModalOpen);
</script>

<style scoped>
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
