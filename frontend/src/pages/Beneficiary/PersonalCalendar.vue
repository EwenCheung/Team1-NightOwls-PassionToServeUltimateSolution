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

  <div class="px-2 pt-6 sm:px-6 lg:px-40">
    <PageHero
      eyebrow="My Events"
      title="Your"
      highlight="schedule"
      lede="Only the events you've signed up for, so you know exactly where to be."
      accent="lime"
    />
    <PageTabs :tabs="calendarTabs" />
  </div>

  <Calendar
    :key="allEvents.length"
    :events="allEvents"
    :canAddExport="true"
    :month-view-label="t('calendar.calendarView')"
    @view-event="openEventDetails"
    @day-events="openDayEvents"
    @next-month="nextMonth"
    @prev-month="prevMonth"
    :current-date="currentDate"
  />

  <!-- View Event -->
  <CalendarModal
    v-model="selectedEventOpen"
    :title="selectedEvent?.title || 'Event Details'"
    size="lg"
    :close-on-backdrop="true"
    :close-on-esc="true"
    z-index="z-[60]"
  >
    <div v-if="selectedEvent">
      <div class="space-y-2 text-sm text-ink-soft text-justify leading-relaxed break-words">
        <div><strong>Description:</strong> {{ selectedEvent.description }}</div>
        <div><strong>Start:</strong> {{ formatDate(selectedEvent.startDate) }} {{ selectedEvent.startTime }}</div>
        <div><strong>End:</strong> {{ formatDate(selectedEvent.endDate) }} {{ selectedEvent.endTime }}</div>
        <div><strong>Location:</strong> {{ selectedEvent.location }}</div>
      </div>

      <!-- Every event on this page is one they signed up for. Keep the photo
           destination visible before the event as guidance, then replace it
           with the uploader automatically once the event has ended. -->
      <section class="mt-5 border-t-2 border-line/12 pt-5">
        <EventPhotoUpload
          v-if="selectedEvent.hasEnded"
          :event-id="selectedEvent.id"
          role="beneficiary"
        />
        <div v-else class="rounded-2xl bg-canvas-deep/60 p-4">
          <p class="ps-eyebrow">Event photos</p>
          <p class="mt-1 text-sm leading-6 text-ink-soft">
            Photo upload will appear here after the event ends.
          </p>
        </div>
      </section>
    </div>
  </CalendarModal>

  <!-- Day list -->
  <Transition name="fade-backdrop" appear>
    <div v-if="openDayDate" class="fixed inset-0 bg-ink/45 backdrop-blur-sm flex items-center justify-center z-51"
    @click="openDayDate = null">
      <div class="ps-card relative mx-4 flex max-h-[70vh] w-full max-w-xs flex-col p-4 sm:mx-auto sm:max-w-sm sm:p-6 md:max-w-md"
      @click.stop>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-bold">Events on {{ formatDate(openDayDate) }}</h2>
          <button @click="openDayDate = null" class="text-ink-soft hover:text-black">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <ul class="space-y-2 overflow-y-scroll hide-scrollbar pr-2 flex-1">
          <li
            v-for="event in dayEvents"
            :key="event.id"
            class="p-3 rounded cursor-pointer hover:scale-101 flex items-center justify-between"
            @click="openEventDetails(event)"
            :class="colorMap[event.color] || 'bg-brand-tint'"
          >
            <div class="flex items-center space-x-2">
              <span
                class="w-2 h-2 rounded-full flex-shrink-0"
                :class="colorMap[event.color] || 'bg-brand'"
              />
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

  <ConfirmUnregisterModal
    :visible="confirmVisible"
    :title="confirmTitle"
    :message="confirmMessage"
    :confirm-text="confirmButtonText"
    :cancel-text="cancelButtonText"
    :show-cancel-button="showCancelButton"
    @confirm="handleConfirm"
    @cancel="handleCancel"
  />

</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { apiClient } from "@/utils/api";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { useModalScrollLock } from "@/composables/useModalScrollLock";
import Calendar from "@/components/Calendar/Calendar.vue";
import Header from "@/components/Header/Header.vue";
import PageHero from "@/components/PageHero.vue";
import CalendarModal from "@/components/Modal/CalendarModal.vue";
import LoadingScreen from "@/components/LoadingScreen.vue";
import ConfirmUnregisterModal from "@/components/Modal/ConfirmUnregisterModal.vue";
import PageTabs from "@/components/PageTabs.vue";
import EventPhotoUpload from "@/components/Blog/EventPhotoUpload.vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();

const calendarTabs = computed(() => [
  { label: t('tabs.allEvents'), href: '/eventcalendar' },
  { label: t('tabs.myCalendar'), href: '/personalcalendar' },
]);

const { user, loading: loadingUser, error: authError, loadOnce } = useAuth();
const { showError } = useToast();
onMounted(async () => {
  await loadOnce();
});

const loadingEvents = ref(false);
const errorMsg = ref('');

const allEvents = ref([]);
const currentDate = ref(new Date())
const year = ref(new Date().getFullYear())
const month = ref(new Date().getMonth() + 1)

const confirmVisible = ref(false)
const confirmTitle = ref('')
const confirmMessage = ref('')
const showCancelButton = ref(true)
const confirmButtonText = ref('Yes')
const cancelButtonText = ref('No')
let confirmResolve = null

function handleConfirm() {
  confirmVisible.value = false
  if (confirmResolve) confirmResolve(true)
}

function handleCancel() {
  confirmVisible.value = false
  if (confirmResolve) confirmResolve(false)
}

const colorMap = {
  event: "bg-coral/15",
  official_event: "bg-brand-tint",
  unofficial_event: "bg-brand-tint",
};

const selectedEvent = ref(null);
const openDayDate = ref(null);

const dayEvents = computed(() => {
  if (!openDayDate.value) return [];
  const dateStr = openDayDate.value.toLocaleDateString("en-CA");
  return allEvents.value
    .filter((e) => e.startDate <= dateStr && e.endDate >= dateStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
});

watch(
  () => loadingUser.value,
  async (done) => {
    if (done === false && user.value) {
      currentDate.value = new Date();
      month.value = currentDate.value.getMonth() + 1;
      year.value = currentDate.value.getFullYear();
      await loadPersonalEvents();
    }
  },
  { immediate: true }
);

function openDayEvents(date) { openDayDate.value = date; }

function openEventDetails(event) {
  selectedEvent.value = event;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = typeof dateStr === 'string' ? new Date(dateStr + 'T00:00:00') : dateStr;
  return date.toLocaleDateString("en-CA", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

const selectedEventOpen = computed({
  get: () => !!selectedEvent.value,
  set: (open) => {
    if (!open) selectedEvent.value = null;
  },
});

function normalizeRow(row) {
  const start = new Date(row.start_ts);
  const end = new Date(row.end_ts);

  const pad    = (n) => String(n).padStart(2, '0');
  const toDate = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const toTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  return {
    id: row.event_id,
    title: row.title || '',
    description: row.description || '',
    // Photo uploads only make sense once the event is over.
    hasEnded: end < new Date(),
    startDate: toDate(start),
    startTime: toTime(start),
    endDate: toDate(end),
    endTime: toTime(end),
    location: row.location || '',
    color: 'event',
  };
}

async function loadPersonalEvents() {
  loadingEvents.value = true;
  errorMsg.value = '';
  try {
    const res = await apiClient.get(`/beneficiary/events/calendar?month=${month.value}&year=${year.value}`);
    const rows = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
    // "My Events" means events this beneficiary actually signed up for —
    // the calendar endpoint returns every event in the month, so filter to
    // the ones with a registration row. `registered_at` is a timestamp, so
    // a presence check is safe even for beneficiary_id 0.
    allEvents.value = rows
      .filter((r) => r.registered_at != null)
      .map(normalizeRow);
  } catch (e) {
    console.error('Failed to load personal events:', e);
    errorMsg.value = e?.message || 'Failed to load personal events';
  } finally {
    loadingEvents.value = false;
  }
}

async function nextMonth() {
  const newDate = new Date(currentDate.value)
  newDate.setMonth(currentDate.value.getMonth() + 1)
  currentDate.value = newDate
  month.value = currentDate.value.getMonth() + 1;
  year.value = currentDate.value.getFullYear();
  await loadPersonalEvents()
}

async function prevMonth() {
  const newDate = new Date(currentDate.value)
  newDate.setMonth(currentDate.value.getMonth() - 1)
  currentDate.value = newDate
  month.value = currentDate.value.getMonth() + 1;
  year.value = currentDate.value.getFullYear();
  await loadPersonalEvents()
}

const isAnyModalOpen = computed(() =>
  !!openDayDate.value || !!selectedEvent.value || confirmVisible.value
);
useModalScrollLock(isAnyModalOpen);

function trapEsc(e) {
  if (e.key === 'Escape') {
    if (selectedEvent.value) return;
    if (openDayDate.value) {
      openDayDate.value = null;
      e.preventDefault();
      e.stopPropagation();
    }
  }
}

onMounted(() => document.addEventListener('keydown', trapEsc, true))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc, true))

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

.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
