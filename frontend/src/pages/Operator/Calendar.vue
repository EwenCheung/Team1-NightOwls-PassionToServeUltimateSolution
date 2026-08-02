<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 text-ink-soft">
    <LoadingScreen/>
  </div>

  <div v-else-if="authError || errorMsg" class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
    <StateBlock variant="error" title="We couldn't load the calendar" :description="authError || errorMsg" />
  </div>

  <div v-else class="mx-auto max-w-7xl px-2 pt-6 sm:px-6 lg:px-10">
    <PageHero
      eyebrow="Organiser"
      title="Event"
      highlight="calendar"
      lede="Everything scheduled across the organisation, so two events never quietly land on the same afternoon."
      accent="brand"
    />
  </div>

  <Calendar
    :key="allEvents.length"
    :events="allEvents"
    :canAddEvent="true"
    :canAddExport="true"
    @add-event="openAddEvent"
    @view-event="openEventDetails"
    @day-events="openDayEvents"
    @next-month="nextMonth"
    @prev-month="prevMonth"
    :current-date="currentDate"
  />

  <!-- Add Event -->
  <CalendarModal v-model="showAddModal" title="Add New Event" size="lg" :close-on-backdrop="!busy" :close-on-esc="!busy" :disable-close-button="busy">
    <form @submit.prevent="addEvent" class="space-y-3">
      <div>
        <input v-model="newEvent.title" type="text" placeholder="Title" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none" />
        <div v-if="validationErrors.title" class="text-coral-deep text-sm mt-1">⚠️ {{ validationErrors.title }}</div>
      </div>
      <div>
        <textarea v-model="newEvent.description" placeholder="Description (optional)" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none"></textarea>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <input v-model="newEvent.startDate" type="date" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none"/>
          <div v-if="validationErrors.startDate" class="text-coral-deep text-sm mt-1">⚠️ {{ validationErrors.startDate }}</div>
        </div>
        <div>
          <input v-model="newEvent.startTime" type="time" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none"/>
          <div v-if="validationErrors.startTime" class="text-coral-deep text-sm mt-1">⚠️ {{ validationErrors.startTime }}</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <input v-model="newEvent.endDate" type="date" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none"/>
          <div v-if="validationErrors.endDate" class="text-coral-deep text-sm mt-1">⚠️ {{ validationErrors.endDate }}</div>
        </div>
        <div>
          <input v-model="newEvent.endTime" type="time" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none"/>
          <div v-if="validationErrors.endTime" class="text-coral-deep text-sm mt-1">⚠️ {{ validationErrors.endTime }}</div>
        </div>
      </div>
      <div>
        <input v-model="newEvent.location" type="text" placeholder="Location (optional)" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand focus:border-brand hover:border-brand transition-all duration-150 outline-none"/>
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" @click="!creating && closeAddEvent()" :disabled="creating" class="bg-canvas-deep hover:bg-canvas-deep active:bg-brand-tint text-ink px-4 py-2 rounded-lg font-medium transition-colors duration-150">Cancel</button>
        <button type="submit" class="bg-sun hover:bg-sun active:bg-sun-deep text-black px-4 py-2 rounded-lg font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed" :disabled="creating">
          <span v-if="creating">Saving…</span><span v-else>Save</span>
        </button>
      </div>
    </form>
  </CalendarModal>

  <!-- View/Edit Event -->
  <CalendarModal v-model="selectedEventOpen" :title="editMode ? 'Edit Event' : (selectedEvent?.title || 'Event Details')" size="lg" :close-on-backdrop="!busy" :close-on-esc="!busy" :disable-close-button="busy" z-index="z-[60]">
    <div v-if="!editMode">
      <span class="inline-block px-3 py-1 rounded-full text-sm font-semibold mb-4"
        :class="colorMap[selectedEvent.color] || 'bg-canvas-deep'">
        {{ (selectedEvent.color || '').toUpperCase() }}
      </span>
      <div class="space-y-2 text-sm text-ink-soft text-justify leading-relaxed break-words">
        <div><strong>Description:</strong> {{ selectedEvent.description }}</div>
        <div><strong>Start:</strong> {{ formatDate(selectedEvent.startDate) }} {{ selectedEvent.startTime }}</div>
        <div><strong>End:</strong> {{ formatDate(selectedEvent.endDate) }} {{ selectedEvent.endTime }}</div>
        <div><strong>Location:</strong> {{ selectedEvent.location }}</div>
      </div>
      <div class="flex justify-end gap-2 mt-4" v-if="isEditable">
        <button @click="startEdit" :disabled="deleting" class="bg-sun hover:bg-sun text-black px-4 py-2 rounded-lg font-medium transition-all duration-150 disabled:opacity-50">Edit</button>
        <button @click="deleteEvent(selectedEvent)" :disabled="deleting" class="px-4 py-2 bg-coral-deep text-white rounded-lg font-medium hover:bg-coral-deep transition-all duration-150 disabled:opacity-50">
          <span v-if="deleting">Deleting…</span><span v-else>Delete</span>
        </button>
      </div>
    </div>
    <form v-else @submit.prevent="saveEventEdit" class="space-y-3 text-sm text-ink-soft">
      <div>
        <input v-model="editEvent.title" type="text" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none" placeholder="Title"/>
        <div v-if="editValidationErrors.title" class="text-coral-deep text-sm mt-1">⚠️ {{ editValidationErrors.title }}</div>
      </div>
      <div><textarea v-model="editEvent.description" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none" placeholder="Description (optional)"></textarea></div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <input v-model="editEvent.startDate" type="date" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none"/>
          <div v-if="editValidationErrors.startDate" class="text-coral-deep text-sm mt-1">⚠️ {{ editValidationErrors.startDate }}</div>
        </div>
        <div>
          <input v-model="editEvent.startTime" type="time" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none"/>
          <div v-if="editValidationErrors.startTime" class="text-coral-deep text-sm mt-1">⚠️ {{ editValidationErrors.startTime }}</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <input v-model="editEvent.endDate" type="date" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none"/>
          <div v-if="editValidationErrors.endDate" class="text-coral-deep text-sm mt-1">⚠️ {{ editValidationErrors.endDate }}</div>
        </div>
        <div>
          <input v-model="editEvent.endTime" type="time" @click="($event) => $event.target.showPicker()" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none"/>
          <div v-if="editValidationErrors.endTime" class="text-coral-deep text-sm mt-1">⚠️ {{ editValidationErrors.endTime }}</div>
        </div>
      </div>
      <div><input v-model="editEvent.location" type="text" class="w-full p-2 border border-line/20 rounded-md focus:ring-1 focus:ring-brand outline-none" placeholder="Location (optional)"/></div>
      <div class="flex justify-end gap-2 mt-4">
        <button type="button" @click="cancelEdit" class="bg-canvas-deep hover:bg-canvas-deep text-ink px-4 py-2 rounded-lg font-medium transition-colors duration-150" :disabled="savingEdit">Cancel</button>
        <button type="submit" class="bg-sun hover:bg-sun text-black px-4 py-2 rounded-lg font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed" :disabled="savingEdit">
          <span v-if="savingEdit">Saving…</span><span v-else>Save</span>
        </button>
      </div>
    </form>
  </CalendarModal>

  <!-- Day list -->
  <CalendarModal v-model="dayModalOpen" :title="`Events on ${formatDate(openDayDate)}`" size="md" :close-on-backdrop="!busy" :close-on-esc="false" :disable-close-button="busy">
    <ul class="space-y-1 overflow-y-scroll pr-1 flex-1">
      <li v-for="event in dayEvents" :key="event.id" class="p-3 rounded cursor-pointer hover:scale-101 flex items-center justify-between"
        @click="openEventDetails(event)" :class="colorMap[event.color] || 'bg-canvas-deep'">
        <div class="flex items-center space-x-2">
          <span class="w-2 h-2 rounded-full flex-shrink-0" :class="colorMap[event.color] || 'bg-line/20'"/>
          <div>
            <p class="font-medium">{{ event.startTime }} - {{ event.endTime }} | {{ event.title }}</p>
            <p class="text-sm">{{ event.location }}</p>
          </div>
        </div>
      </li>
    </ul>
  </CalendarModal>

  <ConfirmUnregisterModal :visible="confirmVisible" :title="confirmTitle" :message="confirmMessage"
    :confirm-text="confirmButtonText" :cancel-text="cancelButtonText" :show-cancel-button="showCancelButton"
    @confirm="handleConfirm" @cancel="handleCancel" />
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { apiClient } from "@/utils/api";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
import { useModalScrollLock } from "@/composables/useModalScrollLock";
import Calendar from "@/components/Calendar/Calendar.vue";
import Header from "@/components/Header/Header.vue";
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import CalendarModal from "@/components/Modal/CalendarModal.vue";
import LoadingScreen from "@/components/LoadingScreen.vue";
import ConfirmUnregisterModal from "@/components/Modal/ConfirmUnregisterModal.vue";

const { user, loading: loadingUser, error: authError, loadOnce } = useAuth();
const { showSuccess, showError } = useToast();

const loading = ref(false);
const errorMsg = ref('');
const allEvents = ref([]);
const currentDate = ref(new Date())
const year = ref(2025)
const month = ref(1)

const confirmVisible = ref(false);
const confirmTitle = ref('');
const confirmMessage = ref('');
const showCancelButton = ref(true);
const confirmButtonText = ref('Yes');
const cancelButtonText = ref('No');
let confirmResolve = null;

function showAlert(message, title = 'Alert') {
  confirmTitle.value = title; confirmMessage.value = message;
  confirmButtonText.value = 'Ok'; cancelButtonText.value = '';
  confirmVisible.value = true; showCancelButton.value = false;
  return new Promise((resolve) => { confirmResolve = () => resolve(true); });
}

function showConfirm(message, title = 'Confirm') {
  confirmTitle.value = title; confirmMessage.value = message;
  confirmVisible.value = true; showCancelButton.value = true;
  return new Promise((resolve) => { confirmResolve = resolve; });
}

function handleConfirm() { confirmVisible.value = false; if (confirmResolve) confirmResolve(true); }
function handleCancel() { confirmVisible.value = false; if (confirmResolve) confirmResolve(false); }

const colorMap = { unofficial_event: "bg-brand", official_event: "bg-brand/40" };

const showAddModal = ref(false);
const newEvent = ref({ title: "", description: "", startDate: "", startTime: "", endDate: "", endTime: "", location: "" });
const validationErrors = ref({});
const selectedEvent = ref(null);
const editMode = ref(false);
const editEvent = ref({});
const editValidationErrors = ref({});
const openDayDate = ref(null);
const deleting = ref(false);
const creating = ref(false);
const savingEdit = ref(false);
const busy = computed(() => creating.value || savingEdit.value || deleting.value);

const isEditable = computed(() => {
  const { source } = parseCompositeId(selectedEvent.value?.id);
  return ['unofficial_event'].includes(source);
});

const dayEvents = computed(() => {
  if (!openDayDate.value) return [];
  const dateStr = openDayDate.value.toLocaleDateString("en-CA");
  return allEvents.value.filter((e) => e.startDate <= dateStr && e.endDate >= dateStr).sort((a, b) => a.startTime.localeCompare(b.startTime));
});

watch(() => loadingUser.value, async (done) => {
  if (done === false && user.value) {
    currentDate.value = new Date();
    month.value = currentDate.value.getMonth() + 1;
    year.value = currentDate.value.getFullYear();
    await loadPersonalEvents();
  }
}, { immediate: true });

function validateEvent(event, errorsRef) {
  errorsRef.value = {};
  const { title, startDate, startTime, endDate, endTime } = event;
  let hasError = false;
  if (!title?.trim()) { errorsRef.value.title = "Please fill this field"; hasError = true; }
  if (!startDate) { errorsRef.value.startDate = "Please select a start date"; hasError = true; }
  if (!startTime) { errorsRef.value.startTime = "Please select a start time"; hasError = true; }
  if (!endDate) { errorsRef.value.endDate = "Please select an end date"; hasError = true; }
  if (!endTime) { errorsRef.value.endTime = "Please select an end time"; hasError = true; }
  if (startDate && startTime && endDate && endTime) {
    const start = new Date(`${startDate}T${startTime}`), end = new Date(`${endDate}T${endTime}`), now = new Date();
    if (start < now) { errorsRef.value.startDate = "Start Date cannot be in the past"; hasError = true; }
    if (end < start) { errorsRef.value.endDate = "End Date must be after Start Date"; errorsRef.value.endTime = "End Time must be after Start Time"; hasError = true; }
  }
  return !hasError;
}

function openDayEvents(date) { openDayDate.value = date; }
function openAddEvent() {
  newEvent.value = { title: "", description: "", startDate: "", startTime: "", endDate: "", endTime: "", location: "", color: "unofficial_event" };
  validationErrors.value = {};
  showAddModal.value = true;
}
function closeAddEvent() { showAddModal.value = false; }

async function addEvent() {
  if (!validateEvent(newEvent.value, validationErrors)) return;
  if (creating.value) return;
  creating.value = true;
  try {
    const eventData = {
      title: newEvent.value.title, description: newEvent.value.description || null,
      location: newEvent.value.location || null,
      start_ts: new Date(`${newEvent.value.startDate}T${newEvent.value.startTime}`).toISOString(),
      end_ts: new Date(`${newEvent.value.endDate}T${newEvent.value.endTime}`).toISOString(),
    };
    await apiClient.post('/operator/calendar/add', eventData);
    closeAddEvent();
    await loadPersonalEvents();
    showSuccess('Event added successfully!');
  } catch (e) {
    console.error('Failed to add event:', e);
    showError(e?.response?.data?.error || 'Failed to add event');
  } finally { creating.value = false; }
}

function openEventDetails(event) { selectedEvent.value = event; editMode.value = false; editEvent.value = { ...event }; }
function startEdit() { if (!isEditable.value) return; editMode.value = true; editValidationErrors.value = {}; }
function cancelEdit() { editMode.value = false; editEvent.value = { ...selectedEvent.value }; editValidationErrors.value = {}; }

function parseCompositeId(id) {
  if (typeof id !== 'string' || !id.includes(':')) return { source: null, sourceId: null };
  const [source, sourceIdStr] = id.split(':');
  return { source, sourceId: Number(sourceIdStr) };
}

async function saveEventEdit() {
  if (!validateEvent(editEvent.value, editValidationErrors)) return;
  if (savingEdit.value) return;
  const { source, sourceId } = parseCompositeId(editEvent.value.id);
  if (!['unofficial_event'].includes(source) || !Number.isFinite(sourceId)) {
    await showAlert('Only your own calendar items can be edited.');
    return;
  }
  const eventData = {
    title: editEvent.value.title?.trim() || null, description: (editEvent.value.description ?? '').trim() || null,
    location: editEvent.value.location?.trim() || null,
    start_ts: new Date(`${editEvent.value.startDate}T${editEvent.value.startTime}`).toISOString(),
    end_ts: new Date(`${editEvent.value.endDate}T${editEvent.value.endTime}`).toISOString(),
  };
  savingEdit.value = true;
  try {
    await apiClient.patch('/operator/calendar/edit', { ...eventData, calendar_event_id: sourceId });
    const updatedIndex = allEvents.value.findIndex(e => e.id === editEvent.value.id);
    if (updatedIndex !== -1) allEvents.value[updatedIndex] = { ...editEvent.value };
    selectedEvent.value = { ...editEvent.value };
    editMode.value = false;
    showSuccess('Event updated successfully!');
  } catch (err) {
    showError(err?.response?.data?.error || err?.message || 'Failed to save event changes');
  } finally { savingEdit.value = false; }
}

async function deleteEvent(event) {
  const { source, sourceId } = parseCompositeId(event.id);
  if (source !== 'unofficial_event') { await showAlert("You can only delete your own operator-created events."); return; }
  if (!(await showConfirm('Are you sure you want to delete this event? This action cannot be undone.'))) return;
  deleting.value = true;
  try {
    await apiClient.delete(`/operator/calendar/delete?calendar_event_id=${sourceId}`);
    await loadPersonalEvents();
    showSuccess('Event deleted successfully!');
    selectedEvent.value = null;
  } catch (err) {
    showError(err?.message || 'Failed to delete event');
  } finally { deleting.value = false; }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = typeof dateStr === 'string' ? new Date(dateStr + 'T00:00:00') : dateStr;
  return date.toLocaleDateString("en-CA", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

const dayModalOpen = computed({
  get: () => !!openDayDate.value,
  set: (open) => { if (!open) openDayDate.value = null; }
});

const selectedEventOpen = computed({
  get: () => !!selectedEvent.value,
  set: (open) => { if (!open) { selectedEvent.value = null; editMode.value = false; } },
});

function normalizePersonalRow(row) {
  const start = new Date(row.start_ts), end = new Date(row.end_ts);
  const pad = (n) => String(n).padStart(2, '0');
  const toDate = (d) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const toTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const color = row.source === 'official_event' ? 'official_event' : row.source === 'unofficial_event' ? 'unofficial_event' : 'unofficial_event';
  return {
    id: `${row.source}:${row.source_id}`,
    title: row.title || '', description: row.description || '',
    startDate: toDate(start), startTime: toTime(start),
    endDate: toDate(end), endTime: toTime(end),
    location: row.location || '', color,
  };
}

async function loadPersonalEvents() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await apiClient.get(`/operator/calendar?month=${month.value}&year=${year.value}`);
    const rows = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
    allEvents.value = rows.map(normalizePersonalRow);
  } catch (e) {
    console.error('Failed to load personal events:', e);
    errorMsg.value = e?.message || 'Failed to load calendar events';
  } finally { loading.value = false; }
}

async function nextMonth() {
  const newDate = new Date(currentDate.value);
  newDate.setMonth(currentDate.value.getMonth() + 1);
  currentDate.value = newDate;
  month.value = currentDate.value.getMonth() + 1;
  year.value = currentDate.value.getFullYear();
  await loadPersonalEvents();
}

async function prevMonth() {
  const newDate = new Date(currentDate.value);
  newDate.setMonth(currentDate.value.getMonth() - 1);
  currentDate.value = newDate;
  month.value = currentDate.value.getMonth() + 1;
  year.value = currentDate.value.getFullYear();
  await loadPersonalEvents();
}

const isAnyModalOpen = computed(() => dayModalOpen.value || selectedEventOpen.value || showAddModal.value || confirmVisible.value);
useModalScrollLock(isAnyModalOpen);

function trapEsc(e) {
  if (e.key === 'Escape') {
    if (selectedEvent.value || showAddModal.value) return;
    if (openDayDate.value && !busy.value) { openDayDate.value = null; e.preventDefault(); e.stopPropagation(); }
  }
}
onMounted(async () => { await loadOnce(); document.addEventListener('keydown', trapEsc, true); });
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc, true));
</script>
<style scoped>
.fade-backdrop-enter-active, .fade-backdrop-leave-active { transition: opacity 0.4s ease; }
.fade-backdrop-enter-from, .fade-backdrop-leave-to { opacity: 0; }
.fade-backdrop-enter-to, .fade-backdrop-leave-from { opacity: 1; }
input[type="time"], input[type="date"] { cursor: pointer !important; }
</style>
