import { defineStore } from 'pinia';
import { ref } from 'vue';
import { apiClient } from '@/utils/api';

const normalizeEvent = (e) => {
  if (!e) return null;
  return {
    event_id: e.event_id ?? e.id,
    id: e.event_id ?? e.id,
    title: e.title ?? '',
    subheader: e.subheader ?? '',
    description: e.description ?? '',
    location: e.location ?? '',
    category: e.category ?? '',
    start_ts: e.start_ts ?? '',
    end_ts: e.end_ts ?? '',
    poster: e.poster ?? '',
    max_signups: e.max_signups ?? 0,
    num_signups: e.num_signups ?? 0,
    num_favourites: e.num_favourites ?? 0,
    max_volunteers: e.max_volunteers ?? 0,
    volunteer_hours: e.volunteer_hours ?? 0,
    skills_needed: e.skills_needed ?? [],
    languages_needed: e.languages_needed ?? [],
    interest_tags: e.interest_tags ?? [],
    signup_link: e.signup_link ?? null,
    form_id: e.form_id ?? null,
    is_published: e.is_published ?? false,
    published_at: e.published_at ?? null
  };
};

export const useEventStore = defineStore('event', () => {
  const selectedEvent = ref(null);
  const allEvents = ref([]);
  const registeredBeneficiaries = ref([]);

  function setEvent(event) {
    selectedEvent.value = event ? normalizeEvent(event) : null;
  }

  async function loadAllEvents() {
    try {
      let res;
      try {
        res = await apiClient.get('/operator/events/byOperator?page=1&numPerPage=1000');
      } catch (e) {
        // Right after login the session cookie can lose a narrow race
        // against this call (browser hasn't committed Set-Cookie yet) —
        // shows up as a transient 401, not actually having zero events.
        // Same race as router/index.js's beforeEach guard; one retry
        // absorbs it instead of leaving "no events" stuck until reload.
        if (e?.code !== 401) throw e;
        await new Promise((resolve) => setTimeout(resolve, 300));
        res = await apiClient.get('/operator/events/byOperator?page=1&numPerPage=1000');
      }
      const events = Array.isArray(res.data) ? res.data : (res.data ?? []);
      allEvents.value = events.map(normalizeEvent);

      if (!selectedEvent.value && allEvents.value.length > 0) {
        setEvent(allEvents.value[0]);
      }
    } catch (e) {
      console.error('Failed to load events:', e);
      allEvents.value = [];
    }
  }

  async function getEventById(eventId) {
    try {
      const res = await apiClient.get(`/operator/events/eventID?event_id=${eventId}`);
      const raw = Array.isArray(res.data) ? res.data[0] : res.data;
      const ev = normalizeEvent(raw);
      return ev;
    } catch (e) {
      console.error('Failed to load event by id:', e);
      return null;
    }
  }

  async function getStudentsRegistered(eventId) {
    try {
      if (!eventId) throw new Error('No event selected!');
      const res = await apiClient.get(`/operator/attendance/event?eventID=${eventId}`);

      let data = res?.data || res;
      if (!Array.isArray(data)) {
        data = [];
      }

      registeredBeneficiaries.value = data.map(s => ({
        id: s.beneficiary_id,
        name: s.name,
        telegram: s.telegram,
        email: s.email,
        registered_at: s.registered_at,
        present: s.present,
        attendance_updated: s.attendance_updated,
        // This map is a whitelist — anything the backend adds and this omits is
        // silently dropped with no error anywhere. These two come from the
        // LEFT JOIN in getRegistrationsByEvent and drive the Certificate column.
        certificate_id: s.certificate_id,
        certificate_issued_at: s.certificate_issued_at
      }));

      return registeredBeneficiaries.value;
    } catch (e) {
      console.error('Failed to load registered beneficiaries:', e);
      registeredBeneficiaries.value = [];
      return [];
    }
  }

  return {
    selectedEvent,
    allEvents,
    registeredStudents: registeredBeneficiaries, // alias for backwards compat in AttendanceTaking
    registeredBeneficiaries,
    setEvent,
    loadAllEvents,
    getEventById,
    getStudentsRegistered
  };
});
