<template>
    <Header v-if="!loadingUser" />

    <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-8 mt-8">
      <LoadingScreen />
    </div>

    <div v-else-if="authError || errorMsg" class="mx-auto max-w-[1200px] px-8 mt-8">
      <StateBlock variant="error" title="We couldn't load this event" :description="authError || errorMsg" />
    </div>

    <div v-else-if="notification.show"
          :class="[
            'ps-card fixed flex flex-col z-50 w-80 max-w-[90%] px-4 py-3 top-20 left-1/2 -translate-x-1/2 lg:top-auto lg:left-auto lg:translate-x-0 lg:bottom-4 lg:right-4',
            notification.type === 'success' ? '!bg-lime' : '!bg-coral'
          ]">
        <div class="flex items-center">
            <span class="flex-1">{{ notification.message }}</span>
            <button @click="closeNotification()"
                    class="ml-4 text-lg font-bold text-ink">
              &times;
            </button>
        </div>
        <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink/15">
            <div class="h-full bg-ink transition-all duration-100 linear"
                  :style="{ width: progressWidth + '%' }">
            </div>
        </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 md:px-8 pt-8 pb-4">
        <div v-if="loadingEvents" class="text-center text-ink-soft mt-10">
            <LoadingScreen />
        </div>

        <StateBlock v-else-if="!store.selectedEvent" class="mt-10"
          title="No events yet"
          description="Create your first event and the logistics board, sign-up list and volunteer roster all appear here." />

        <div v-else>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <section class="col-span-4 sm:col-span-12">
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-10 mb-3">
                <ClubSelectEvent @update:selected="store.setEvent($event)" />
                <div class="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                  <div v-if="!store.selectedEvent?.is_published" class="flex flex-col gap-2">
                    <button
                      @click="publishEvent"
                      :disabled="publishing"
                      class="ps-btn ps-btn-primary">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span class="whitespace-nowrap">{{ publishing ? 'Publishing…' : 'Publish' }}</span>
                    </button>
                    <!-- Opt-in, defaulting to off. Publishing shouldn't
                         silently message every beneficiary, and a
                         republish after an edit rarely needs a second
                         "new event" announcement. -->
                    <label class="flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-full px-2 text-xs font-semibold text-ink-soft transition-colors hover:bg-brand-tint/60">
                      <input
                        type="checkbox"
                        v-model="announceOnPublish"
                        :disabled="publishing"
                        class="h-5 w-5 rounded-md border-2 border-line/25 accent-[var(--color-brand)]"
                      />
                      Announce to members
                    </label>
                  </div>
                  <button v-else
                    @click="unpublishEvent"
                    :disabled="publishing"
                    class="ps-btn ps-btn-ghost">
                    <span class="whitespace-nowrap">{{ publishing ? 'Unpublishing…' : 'Unpublish' }}</span>
                  </button>
                  <!-- End Event sits with the other event-level actions rather
                       than inside a tab: it is the moment the event is over,
                       and it releases BOTH volunteer hours and participant
                       certificates. Gated on the event having started, not
                       ended — a multi-day event's organiser reasonably closes
                       out early, and the confirmation carries that warning. -->
                  <!-- Shown disabled rather than hidden before the event
                       starts. Hiding it left the operator with no button and
                       no reason, which reads as a missing feature rather than
                       a not-yet action. -->
                  <button
                    @click="showEndEvent = true"
                    :disabled="endingEvent || !hasEventStarted"
                    :title="hasEventStarted ? undefined : `This event hasn't started yet — it begins ${formatStartWhen(store.selectedEvent?.start_ts)}`"
                    :class="['ps-btn', store.selectedEvent?.completed_at ? 'ps-btn-ghost' : 'ps-btn-primary']">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span class="whitespace-nowrap">
                      {{ store.selectedEvent?.completed_at
                          ? `Ended ${formatShortDate(store.selectedEvent.completed_at)}`
                          : 'End Event' }}
                    </span>
                  </button>
                  <button @click="openEditForm"
                    :disabled="hasEventStarted"
                    class="ps-btn ps-btn-ghost">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
                    </svg>
                    <span class="whitespace-nowrap">Edit Event</span>
                  </button>
                  <button @click="confirmDeleteEvent"
                    :disabled="hasEventStarted"
                    class="ps-btn ps-btn-ghost !text-coral-deep hover:!bg-coral hover:!text-ink">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-4h4m-4 0a1 1 0 00-1 1v1h6V4a1 1 0 00-1-1m-4 0h4" />
                    </svg>
                    <span class="whitespace-nowrap">Delete Event</span>
                  </button>
                  <button @click="exportAttendance"
                    :disabled="!beneficiaries || beneficiaries.length === 0"
                    class="ps-btn ps-btn-ghost">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span class="whitespace-nowrap">Export Attendance</span>
                  </button>
                  <button @click="openQrModal"
                    :disabled="!store.selectedEvent?.is_published"
                    :title="!store.selectedEvent?.is_published ? 'Publish the event first' : 'Generate a QR code linking to this event'"
                    class="ps-btn ps-btn-ghost">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v2m0-2v-2m0 2h2m-2-2h-2m6-8v2m0-2h2m-2 0h-2M4 8h4M4 4h4v4H4V4zm12 0h4v4h-4V4zM4 16h4v4H4v-4z" />
                    </svg>
                    <span class="whitespace-nowrap">Generate QR</span>
                  </button>
                </div>
              </div>
              </section>
            </div>

            <Transition name="fade-backdrop" appear>
              <div v-if="showQrModal" class="fixed inset-0 z-[200] flex items-center justify-center bg-ink/70 backdrop-blur-sm px-4" @click.self="showQrModal = false">
                <div class="ps-card relative w-full max-w-sm !bg-ink overflow-hidden">
                  <QrCodeModal
                    :value="publicEventUrl"
                    :name="store.selectedEvent?.title"
                    title="Event QR Code"
                    value-label="Link"
                    @close="showQrModal = false"
                  />
                </div>
              </div>
            </Transition>
            <NewEventForm v-if="showEditFormModal" :visible="showEditFormModal" @created="handleCreated" @close="handleClose" :isNew="false" :eventData="store.selectedEvent"/>
            <Transition name="fade-backdrop" appear>
              <div v-if="showEditFormModal" class="fixed inset-0 z-51 bg-ink/45 backdrop-blur-sm"></div>
            </Transition>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <section class="lg:col-span-9 space-y-6 animate-fade-in">
                    <ClubSummaryCard :event="eventWithPresentCount" />
                    <StateBlock v-if="Array.isArray(beneficiaries) && beneficiaries.length === 0"
                        title="No sign-ups yet"
                        description="Once this event is published, members who register will appear here with their form responses." />
                    <!-- Scanning is available for any event the operator owns,
                         regardless of sign-up count, and stays available right
                         up until the event ends — walk-ins get registered at
                         the door, so gating on existing sign-ups locked the
                         scanner out of exactly the case it's needed for.
                         Rendered as a span once the event has ended so the
                         dead state can't be clicked, matching the desktop
                         tile below; `disabled` does nothing on an anchor. -->
                    <component
                        :is="hasEventEnded ? 'span' : 'RouterLink'"
                        v-if="role === 'operator'"
                        :to="hasEventEnded ? undefined : { name: 'operatorattendance', query: { eventId: store.selectedEvent?.event_id } }"
                        :aria-disabled="hasEventEnded ? 'true' : undefined"
                        class="ps-btn lg:hidden w-full !min-h-12"
                        :class="hasEventEnded ? 'ps-btn-ghost opacity-50 cursor-not-allowed' : 'ps-btn-primary'">
                        {{ hasEventEnded ? 'Event has ended' : 'Scan attendance' }}
                    </component>
                </section>

                <section class="lg:col-span-3 flex lg:flex-col items-center justify-center space-y-10 animate-fade-in">
                    <component
                        :is="hasEventEnded ? 'div' : 'RouterLink'"
                        v-if="role === 'operator'"
                        :to="hasEventEnded ? undefined : { name: 'operatorattendance', query: { eventId: store.selectedEvent?.event_id } }"
                        :aria-disabled="hasEventEnded ? 'true' : undefined"
                        :class="[
                          'ps-card hidden lg:flex relative w-40 aspect-square flex-col items-center justify-center overflow-hidden',
                          hasEventEnded ? 'opacity-50 cursor-not-allowed' : 'ps-hover-lift group'
                        ]">
                        <div class="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-brand z-1"></div>
                        <div class="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-brand z-1"></div>
                        <div class="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-brand z-1"></div>
                        <div class="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-brand z-1"></div>
                        <div class="absolute inset-0 bg-brand-tint/60 opacity-0 group-hover:opacity-100
                                    transition-opacity duration-300 flex items-center justify-center">
                            <span class="text-brand font-medium text-center px-2 translate-y-4 group-hover:translate-y-0
                            transition-transform duration-300">Click to scan attendance</span>
                        </div>
                    </component>
                </section>
            </div>

            <div class="mt-1 animate-fade-in">
                <div class="ps-tabstrip w-fit mb-5" role="tablist">
                    <button v-for="tab in peopleTabs" :key="tab.key" @click="activeTab = tab.key"
                        role="tab" :aria-selected="activeTab === tab.key"
                        class="ps-navpill"
                        :class="activeTab === tab.key ? 'ps-navpill-active' : ''">
                        <span v-if="activeTab === tab.key" class="h-2 w-2 shrink-0 rounded-full bg-teal-deep" aria-hidden="true"></span>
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
                    :volunteer-hours="Number(store.selectedEvent?.volunteer_hours ?? 0)"
                />

                <KanbanBoard v-else-if="activeTab === 'logistics'"
                    :event-id="store.selectedEvent?.event_id"
                />

                <EventBlogPanel v-else-if="activeTab === 'blog'"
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

            <EndEventModal
              v-if="showEndEvent && store.selectedEvent"
              :event-id="store.selectedEvent.event_id"
              :busy="endingEvent"
              @close="showEndEvent = false"
              @confirm="endEvent"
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
import StateBlock from '@/components/StateBlock.vue'
  import ClubSelectEvent from '@/components/Button/ClubSelectEvent.vue'
  import ClubSummaryCard from '@/components/Card/ClubSummaryCard.vue'
  import ConfirmUnregisterModal from '@/components/Modal/ConfirmUnregisterModal.vue'
  import EndEventModal from '@/components/Modal/EndEventModal.vue'
  import QrCodeModal from '@/components/Modal/QrCodeModal.vue'
  import LoadingScreen from '@/components/LoadingScreen.vue'
  import NewEventForm from '@/components/Modal/NewEventForm.vue'
  import BeneficiaryTable from '@/components/People/BeneficiaryTable.vue'
  import VolunteerTable from '@/components/People/VolunteerTable.vue'
  import KanbanBoard from '@/components/Kanban/KanbanBoard.vue'
  import EventBlogPanel from '@/components/Blog/EventBlogPanel.vue'

  const peopleTabs = [
    { key: 'beneficiaries', label: 'Members' },
    { key: 'volunteers', label: 'Volunteers' },
    { key: 'logistics', label: 'Logistics' },
    { key: 'blog', label: 'Blog' },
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
  const showQrModal = ref(false)
  const publishing = ref(false)
  const showEndEvent = ref(false)
  const endingEvent = ref(false)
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

  // "Ended" means the operator pressed End Event (completed_at), NOT that the
  // scheduled end_ts passed. Marking attendance IS the post-event paperwork:
  // an event finishing at 11pm gets reconciled the next morning, so freezing
  // the roster on end_ts left everyone unmarked — and End Event only issues
  // certificates to people marked present, so nobody could ever be certified.
  // The roster stays editable right up until hours and certificates are
  // actually released, which is also what makes this agree with the button
  // label below (it reads "Ended <date>" off the same completed_at).
  const hasEventEnded = computed(() => !!store.selectedEvent?.completed_at);

  const eventWithPresentCount = computed(() => {
    if (!store.selectedEvent) return {};
    const presentCount = beneficiaries.value.filter(b => b.present === true).length;
    return { ...store.selectedEvent, present: presentCount };
  });

  // Public event page lives on the frontend origin (the same host this
  // operator UI is served from), not the API — /events/:id is a frontend
  // route that itself calls the /public/events API.
  const publicEventUrl = computed(() => {
    if (!store.selectedEvent?.event_id) return '';
    return `${window.location.origin}/events/${store.selectedEvent.event_id}`;
  });

  function openQrModal() {
    if (!store.selectedEvent?.is_published) return;
    showQrModal.value = true;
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
          ? 'Event published and announced to members.'
          : 'Event published — members can now sign up.'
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
      showSuccess('Event moved back to recruiting — no longer visible to members.');
    } catch (e) {
      console.error('Error unpublishing event:', e);
      showError('Failed to unpublish event. Please try again.');
    } finally {
      publishing.value = false;
    }
  }

  // The one action that closes an event out. Safe to run more than once — the
  // backend tops up anyone marked present since the last run and never
  // double-issues, so no client-side guard beyond the busy flag is needed.
  async function endEvent({ issueCertificates } = {}) {
    const eventId = store.selectedEvent?.event_id;
    if (!eventId || endingEvent.value) return;
    endingEvent.value = true;
    try {
      // Explicit rather than omitted: the modal showed the operator a ticked or
      // unticked box, and the release must do what the box said even if the
      // server-side default would disagree.
      const res = await apiClient.post(`/operator/events/${eventId}/complete`, {
        issue_certificates: !!issueCertificates,
      });

      // Re-read rather than patching locally: the certificate column reads
      // certificate_issued_at, which is joined onto the attendance query.
      await store.getStudentsRegistered(eventId);
      beneficiaries.value = store.registeredBeneficiaries;
      if (store.selectedEvent) store.selectedEvent.completed_at = res.completed_at;

      const parts = [];
      if (res.certificates_issued) parts.push(`${res.certificates_issued} certificate${res.certificates_issued === 1 ? '' : 's'}`);
      if (res.volunteers_issued) parts.push(`${res.hours_total}h to ${res.volunteers_issued} volunteer${res.volunteers_issued === 1 ? '' : 's'}`);
      showSuccess(
        parts.length
          ? `Event ended — released ${parts.join(' and ')}.`
          : issueCertificates
            ? 'Event ended — everyone already had theirs.'
            : 'Event ended. No certificates issued.'
      );
      showEndEvent.value = false;
    } catch (e) {
      console.error('Error ending event:', e);
      showError(e.message || 'Failed to end event');
    } finally {
      endingEvent.value = false;
    }
  }

  function formatShortDate(ts) {
    return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
  }

  // Used only in the disabled End Event tooltip, so the operator can see how
  // long they're waiting rather than just being told "not yet".
  function formatStartWhen(ts) {
    if (!ts) return 'later';
    return new Date(ts).toLocaleString('en-SG', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    });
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
      showSuccess('Member unregistered successfully!');
    } catch (e) {
      console.error('Error unregistering beneficiary:', e);
      showConfirmModal.value = false;
      beneficiaryToDelete.value = null;
      showError('Failed to unregister member');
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
