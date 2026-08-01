<template>
    <Header v-if="!loadingUser" />

    <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-8 mt-8">
      <LoadingScreen />
    </div>

    <div v-else-if="authError" class="mx-auto max-w-[1200px] px-8 mt-8 text-red-600">
      {{ authError }}
    </div>

    <div v-else-if="errorMsg" class="mx-auto max-w-[1200px] px-8 mt-8 text-red-600">
      {{ errorMsg }}
    </div>

    <div v-else-if="notification.show"
          :class="[
            'fixed px-4 py-3 rounded shadow flex flex-col z-50 w-80 max-w-[90%] top-20 left-1/2 -translate-x-1/2 lg:top-auto lg:left-auto lg:translate-x-0 lg:bottom-4 lg:right-4',
            notification.type === 'success' ? 'bg-green-100 border border-green-400 text-green-800' : 'bg-red-100 border border-red-400 text-red-800'
          ]">
        <div class="flex items-center">
            <span class="flex-1">{{ notification.message }}</span>
            <button @click="closeNotification()"
                    :class="['ml-4 font-bold', notification.type === 'success' ? 'text-green-800 hover:text-green-900' : 'text-red-800 hover:text-red-900']">
              &times;
            </button>
        </div>
        <div :class="['w-full h-1 rounded mt-2 overflow-hidden', notification.type === 'success' ? 'bg-green-200' : 'bg-red-200']">
            <div :class="['h-full transition-all duration-100 linear', notification.type === 'success' ? 'bg-green-600' : 'bg-red-600']"
                  :style="{ width: progressWidth + '%' }">
            </div>
        </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 md:px-8 pt-8 pb-4">
        <div v-if="loadingEvents" class="text-center text-gray-500 mt-10">
            <LoadingScreen />
        </div>

        <div v-else-if="!store.selectedEvent" class="text-center text-gray-500 mt-10">
            You have no events created
        </div>

        <div v-else>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <section class="col-span-4 sm:col-span-12">
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-10 mb-3">
                <ClubSelectEvent @update:selected="store.setEvent($event)" />
                <div class="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                  <div v-if="!store.selectedEvent?.is_published" class="flex flex-col gap-1.5">
                    <button
                      @click="publishEvent"
                      :disabled="publishing"
                      class="px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition
                             bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-60 disabled:cursor-not-allowed">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span class="whitespace-nowrap">{{ publishing ? 'Publishing…' : 'Publish' }}</span>
                    </button>
                    <!-- Opt-in, defaulting to off. Publishing shouldn't
                         silently message every beneficiary, and a
                         republish after an edit rarely needs a second
                         "new event" announcement. -->
                    <label class="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        v-model="announceOnPublish"
                        :disabled="publishing"
                        class="h-3.5 w-3.5 rounded border-gray-300"
                      />
                      Announce to beneficiaries
                    </label>
                  </div>
                  <button v-else
                    @click="unpublishEvent"
                    :disabled="publishing"
                    class="px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 text-sm transition
                           bg-white border border-gray-300 text-gray-500 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed">
                    <span class="whitespace-nowrap">{{ publishing ? 'Unpublishing…' : 'Unpublish' }}</span>
                  </button>
                  <button @click="openEditForm"
                    :disabled="hasEventStarted"
                    :class="[
                      'px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition',
                      hasEventStarted
                        ? 'bg-gray-100 border border-gray-300 text-gray-400 cursor-not-allowed'
                        : 'bg-white border border-purple-500 text-purple-600 hover:bg-purple-50'
                    ]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
                    </svg>
                    <span class="whitespace-nowrap">Edit Event</span>
                  </button>
                  <button @click="confirmDeleteEvent"
                    :disabled="hasEventStarted"
                    :class="[
                      'px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition',
                      hasEventStarted
                        ? 'bg-gray-100 border border-gray-300 text-gray-400 cursor-not-allowed'
                        : 'bg-white border border-red-500 text-red-600 hover:bg-red-50'
                    ]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-4h4m-4 0a1 1 0 00-1 1v1h6V4a1 1 0 00-1-1m-4 0h4" />
                    </svg>
                    <span class="whitespace-nowrap">Delete Event</span>
                  </button>
                  <button @click="exportAttendance"
                    :disabled="!beneficiaries || beneficiaries.length === 0"
                    :class="[
                      'px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition',
                      !beneficiaries || beneficiaries.length === 0
                        ? 'bg-gray-100 border border-gray-300 text-gray-400 cursor-not-allowed'
                        : 'bg-white border border-purple-500 text-purple-600 hover:bg-purple-50'
                    ]">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span class="whitespace-nowrap">Export Attendance</span>
                  </button>
                </div>
              </div>
              </section>
            </div>
            <NewEventForm v-if="showEditFormModal" :visible="showEditFormModal" @created="handleCreated" @close="handleClose" :isNew="false" :eventData="store.selectedEvent"/>
            <Transition name="fade-backdrop" appear>
              <div v-if="showEditFormModal" class="fixed inset-0 z-51 bg-black/30"></div>
            </Transition>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <section class="lg:col-span-9 space-y-6 animate-fade-in">
                    <ClubSummaryCard :event="eventWithPresentCount" />
                    <div v-if="Array.isArray(beneficiaries) && beneficiaries.length === 0" class="text-gray-500 text-center lg:ml-50">
                        No response yet
                    </div>
                    <component
                        :is="hasEventEnded ? 'div' : 'RouterLink'"
                        v-if="role === 'operator' && beneficiaries.length >= 0"
                        :to="hasEventEnded ? undefined : { name: 'operatorattendance', query: { eventId: store.selectedEvent?.event_id } }"
                        :class="[
                          'lg:hidden w-full h-12 shadow flex items-center justify-center text-white font-medium rounded-md transition-all duration-200',
                          hasEventEnded
                            ? 'bg-gray-300 cursor-not-allowed'
                            : 'bg-purple-500 hover:shadow-lg hover:bg-purple-600'
                        ]">
                        Click to scan attendance
                    </component>
                </section>

                <section class="lg:col-span-3 flex lg:flex-col items-center justify-center space-y-10 animate-fade-in">
                    <component
                        :is="hasEventEnded ? 'div' : 'RouterLink'"
                        v-if="role === 'operator' && beneficiaries.length >= 0"
                        :to="hasEventEnded ? undefined : { name: 'operatorattendance', query: { eventId: store.selectedEvent?.event_id } }"
                        :class="[
                          'hidden lg:flex relative -translate-y-2 w-40 aspect-square bg-white shadow-[0_0_15px_rgba(0,0,0,0.15)] flex-col items-center justify-center rounded-2xl transition-all duration-200',
                          hasEventEnded
                            ? 'opacity-50 cursor-not-allowed'
                            : 'focus:outline-none focus:ring-2 focus:ring-purple-400 hover:scale-110 group'
                        ]">
                        <div class="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-purple-600 z-1"></div>
                        <div class="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-purple-600 z-1"></div>
                        <div class="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-purple-600 z-1"></div>
                        <div class="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-purple-600 z-1"></div>
                        <div class="absolute inset-0 bg-purple-100/60 opacity-0 group-hover:opacity-100
                                    transition-opacity duration-300 flex items-center justify-center">
                            <span class="text-purple-600 font-medium text-center px-2 translate-y-4 group-hover:translate-y-0
                            transition-transform duration-300">Click to scan attendance</span>
                        </div>
                    </component>
                </section>
            </div>

            <div class="mt-1 animate-fade-in">
                <div class="flex border-b border-gray-200 mb-4">
                    <button v-for="tab in peopleTabs" :key="tab.key" @click="activeTab = tab.key"
                        :class="['px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
                          activeTab === tab.key ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500 hover:text-gray-700']">
                        {{ tab.label }}
                    </button>
                </div>

                <BeneficiaryTable v-if="activeTab === 'beneficiaries'"
                    :beneficiaries="beneficiaries"
                    :has-event-ended="hasEventEnded"
                    :event-id="store.selectedEvent?.event_id"
                    @mark-attendance="markAttendance"
                    @unregister="confirmUnregister"
                />

                <VolunteerTable v-else-if="activeTab === 'volunteers'"
                    :event-id="store.selectedEvent?.event_id"
                />

                <KanbanBoard v-else-if="activeTab === 'logistics'"
                    :event-id="store.selectedEvent?.event_id"
                />

                <ConfirmUnregisterModal
                    :visible="showConfirmModal"
                    title="Confirm Unregister"
                    :message="`Are you sure you want to unregister <strong>${beneficiaryToDelete?.name}</strong>?`"
                    confirmText="Yes"
                    cancelText="No"
                    @confirm="deleteBeneficiary"
                    @cancel="cancelDelete"
                />
            </div>

            <ConfirmUnregisterModal
              :visible="showDeleteEventModal"
              title="Confirm Delete Event"
              message="Are you sure you want to delete this event? This action cannot be undone."
              confirmText="Yes"
              cancelText="No"
              @confirm="deleteEvent"
              @cancel="cancelDelete"
            />
        </div>
    </div>
</template>

  <script setup>
  import { ref, reactive, watch, onMounted, computed } from 'vue'
  import { useEventStore } from '@/stores/useEventStore'
  import { useAuth } from '@/composables/useAuth'
  import { useToast } from '@/composables/useToast'
  import { useModalScrollLock } from '@/composables/useModalScrollLock'
  import { apiClient } from '@/utils/api'
  import { useRoute } from 'vue-router'

  import Header from '@/components/Header/Header.vue'
  import ClubSelectEvent from '@/components/Button/ClubSelectEvent.vue'
  import ClubSummaryCard from '@/components/Card/ClubSummaryCard.vue'
  import ConfirmUnregisterModal from '@/components/Modal/ConfirmUnregisterModal.vue'
  import LoadingScreen from '@/components/LoadingScreen.vue'
  import NewEventForm from '@/components/Modal/NewEventForm.vue'
  import BeneficiaryTable from '@/components/People/BeneficiaryTable.vue'
  import VolunteerTable from '@/components/People/VolunteerTable.vue'
  import KanbanBoard from '@/components/Kanban/KanbanBoard.vue'

  const peopleTabs = [
    { key: 'beneficiaries', label: 'Beneficiaries' },
    { key: 'volunteers', label: 'Volunteers' },
    { key: 'logistics', label: 'Logistics' },
  ]
  const activeTab = ref('beneficiaries')

  const { loading: loadingUser, error: authError, role, loadOnce, refresh } = useAuth();
  const { showSuccess, showError } = useToast();
  const route = useRoute();

  const errorMsg = ref('');
  const notification = reactive({ show: false, message: '', type: 'error' })
  const progressWidth = ref(100)
  let progressInterval = null

  const showEditFormModal = ref(false)
  const showConfirmModal = ref(false)
  const showDeleteEventModal = ref(false)
  const publishing = ref(false)
  const loadingEvents = ref(true)
  const beneficiaryToDelete = ref(null)
  const queuedMessage = ref('')
  const queuedEventId = ref(null)

  function handleCreated({ message, eventId }) {
    queuedMessage.value = message
    queuedEventId.value = eventId
  }

  const Event = reactive({
    event_name: '', subheader: '', description: '',
    start_date: '', end_date: '', location: '', poster: '', max_num: 0, tag: ''
  });

  const beneficiaries = ref([]);
  const store = useEventStore();

  const hasEventStarted = computed(() => {
    if (!store.selectedEvent?.start_ts) return false;
    return new Date(store.selectedEvent.start_ts).getTime() <= Date.now();
  });

  const hasEventEnded = computed(() => {
    if (!store.selectedEvent?.end_ts) return false;
    return new Date(store.selectedEvent.end_ts).getTime() <= Date.now();
  });

  const eventWithPresentCount = computed(() => {
    if (!store.selectedEvent) return {};
    const presentCount = beneficiaries.value.filter(b => b.present === true).length;
    return { ...store.selectedEvent, present: presentCount };
  });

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
    try {
      await loadOnceWithRetry();
      await store.loadAllEvents();
      const eventIdFromRoute = route.params.eventId;
      if (eventIdFromRoute) {
        const targetEvent = store.allEvents.find(
          e => String(e.event_id) === String(eventIdFromRoute) || String(e.id) === String(eventIdFromRoute)
        );
        if (targetEvent) { store.setEvent(targetEvent); return; }
      } else if (!store.selectedEvent && store.allEvents.length > 0) {
        store.setEvent(store.allEvents[0]);
      }
    } catch (e) { console.error('Error initializing OperatorEvents:', e); }
    finally { loadingEvents.value = false; }
  })

  let suppressWatcher = false;

  watch(() => store.selectedEvent, async (event) => {
    if (suppressWatcher || (!event?.event_id && !event?.id)) return;
    const eventId = event.event_id;
    try {
      const [eventDetailsRes, beneficiariesData] = await Promise.all([
        apiClient.get(`/operator/events/eventID?event_id=${eventId}`),
        store.getStudentsRegistered(eventId)
      ]);
      let data = eventDetailsRes?.data || eventDetailsRes;
      if (Array.isArray(data)) data = data[0];
      if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) return;
      Object.assign(Event, {
        event_name: data.title || '', subheader: data.subheader || '',
        start_date: data.start_ts || '', end_date: data.end_ts || '',
        location: data.location || '', poster: data.poster || '', max_num: data.max_signups || 0,
      });
      beneficiaries.value = beneficiariesData;
    } catch (e) { console.error('Watcher: Error loading event', e); }
  }, { immediate: true });

  async function handleClose() {
    showEditFormModal.value = false;
    queuedMessage.value = '';
    const currentSelectedId = store.selectedEvent?.event_id;
    if (!currentSelectedId) return;
    suppressWatcher = true;
    try {
      beneficiaries.value = await store.getStudentsRegistered(currentSelectedId);
    } catch (e) { console.error('handleClose: Error loading beneficiaries:', e); }
    finally { suppressWatcher = false; }
    setTimeout(async () => {
      try { suppressWatcher = true; await store.loadAllEvents(); suppressWatcher = false; }
      catch (e) { console.error('Error refreshing events list:', e); suppressWatcher = false; }
    }, 500);
  }

  async function deleteEvent() {
    try {
      const eventId = store.selectedEvent?.event_id;
      if (!eventId) { showDeleteEventModal.value = false; return; }
      await apiClient.delete(`/operator/events/${eventId}`);
      showDeleteEventModal.value = false;
      store.allEvents = store.allEvents.filter(e => e.event_id !== eventId);
      if (store.allEvents.length > 0) store.setEvent(store.allEvents[0]);
      else { store.setEvent(null); beneficiaries.value = []; }
      showSuccess('Event deleted successfully!');
    } catch (e) {
      console.error('Error deleting event:', e);
      showDeleteEventModal.value = false;
      showError('Failed to delete event. Please try again.');
    }
  }

  // Opt-in per publish, defaulting to off: publishing should never
  // silently broadcast to every beneficiary, and republishing after an
  // edit rarely warrants a second "new event" message.
  const announceOnPublish = ref(false);

  async function publishEvent() {
    const eventId = store.selectedEvent?.event_id;
    if (!eventId || publishing.value) return;
    publishing.value = true;
    try {
      await apiClient.patch(`/operator/events/${eventId}/publish`, {
        announce: announceOnPublish.value,
      });
      store.setEvent({ ...store.selectedEvent, is_published: true });
      showSuccess(
        announceOnPublish.value
          ? 'Event published and announced to beneficiaries.'
          : 'Event published — beneficiaries can now sign up.'
      );
      announceOnPublish.value = false;
    } catch (e) {
      console.error('Error publishing event:', e);
      showError('Failed to publish event. Please try again.');
    } finally {
      publishing.value = false;
    }
  }

  async function unpublishEvent() {
    const eventId = store.selectedEvent?.event_id;
    if (!eventId || publishing.value) return;
    publishing.value = true;
    try {
      await apiClient.patch(`/operator/events/${eventId}/unpublish`);
      store.setEvent({ ...store.selectedEvent, is_published: false });
      showSuccess('Event moved back to recruiting — no longer visible to beneficiaries.');
    } catch (e) {
      console.error('Error unpublishing event:', e);
      showError('Failed to unpublish event. Please try again.');
    } finally {
      publishing.value = false;
    }
  }

  async function markAttendance(beneficiary) {
    try {
      const eventId = store.selectedEvent?.event_id;
      if (!eventId) return;
      const endpoint = beneficiary.present ? '/operator/attendance/present' : '/operator/attendance/absent';
      await apiClient.patch(endpoint, { beneficiaryID: beneficiary.id, eventID: eventId });
    } catch (e) {
      console.error('Error marking attendance:', e);
      showNotification(`Failed to mark attendance: ${e.message}`, 4000);
      beneficiary.present = !beneficiary.present;
    }
  }

  function openEditForm() { showEditFormModal.value = true; }
  function confirmUnregister(b) { beneficiaryToDelete.value = b; showConfirmModal.value = true; }

  async function deleteBeneficiary() {
    try {
      const eventId = store.selectedEvent?.event_id;
      const b = beneficiaryToDelete.value;
      if (!eventId || !b) return;
      await apiClient.delete(`/operator/attendance/unregister?beneficiaryID=${b.id}&eventID=${eventId}`);
      beneficiaries.value = beneficiaries.value.filter(x => x.id !== b.id);
      const eventDetailsRes = await apiClient.get(`/operator/events/eventID?event_id=${eventId}`);
      let data = eventDetailsRes?.data || eventDetailsRes;
      if (Array.isArray(data)) data = data[0];
      if (data) store.setEvent({ ...store.selectedEvent, num_signups: data.num_signups || 0 });
      showConfirmModal.value = false;
      beneficiaryToDelete.value = null;
      showSuccess('Beneficiary unregistered successfully!');
    } catch (e) {
      console.error('Error unregistering beneficiary:', e);
      showConfirmModal.value = false;
      beneficiaryToDelete.value = null;
      showError('Failed to unregister beneficiary');
    }
  }

  function cancelDelete() { showConfirmModal.value = false; beneficiaryToDelete.value = null; showDeleteEventModal.value = false; }
  function confirmDeleteEvent() { showDeleteEventModal.value = true; }

  function showNotification(msg, duration = 5000, type = 'error') {
    notification.message = msg; notification.type = type; notification.show = true; progressWidth.value = 100;
    if (progressInterval) clearInterval(progressInterval);
    const step = 100 / (duration / 100);
    progressInterval = setInterval(() => { progressWidth.value -= step; if (progressWidth.value <= 0) closeNotification(); }, 100);
  }
  function closeNotification() { notification.show = false; if (progressInterval) clearInterval(progressInterval); }

  async function exportAttendance() {
    try {
      const response = await apiClient.getBlob(`/operator/events/exportdata?event_id=${store.selectedEvent?.event_id}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance-event-${store.selectedEvent?.event_id}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showSuccess('Attendance exported successfully!');
    } catch(e) {
      console.error('Error Exporting Attendance:', e);
      showError('Failed to export attendance');
    }
  }

  const isAnyModalOpen = computed(() => showEditFormModal.value);
  useModalScrollLock(isAnyModalOpen);
  </script>

<style scoped>
@keyframes fade-in { from { opacity: 0; transform: scale(0.95) } to { opacity: 1; transform: scale(1); } }
.animate-fade-in { animation: fade-in 0.4s ease-in-out; }
.fade-backdrop-enter-active, .fade-backdrop-leave-active { transition: opacity 0.4s ease; }
.fade-backdrop-enter-from, .fade-backdrop-leave-to { opacity: 0; }
.fade-backdrop-enter-to, .fade-backdrop-leave-from { opacity: 1; }
</style>
