<template>
  <Header />

  <main class="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6">
    <PageHero
      eyebrow="Organiser"
      title="Your"
      highlight="workspace"
      lede="Your details, your latest event, and what's happened recently across the organisation."
      accent="teal"
    />
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- LEFT COLUMN -->
      <section class="lg:col-span-7 space-y-4">
        <!-- top identity row -->
        <div class="flex items-center gap-3">
          <div class="relative">
            <img
              :src="operatorAvatarUrl"
              :key="operatorAvatarUrl"
              alt="Operator picture"
              class="h-12 w-12 rounded-full border-2 border-line object-cover"
            />
            <button
              class="ps-btn-circle absolute bottom-0 right-0 !h-8 !w-8"
              aria-label="Change operator picture"
              @click="showEdit = true"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" stroke-linejoin="round"
                class="w-3 h-3 text-ink-soft">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
              </svg>
            </button>
          </div>
          <h2 class="ps-display text-2xl">{{ operatorDetails.name }}</h2>
        </div>
        <!-- Operator details card -->
        <div class="ps-card p-6">
            <ProfileDetails
              :items="operatorDetails"
              :fields="operatorFields"
              :editable="false"
            />
        </div>

        <!-- Latest Event -->
        <h2 class="ps-eyebrow mt-8 text-teal-deep">Latest Event</h2>
        <ClubSummaryCard :event="latestEvent" />

        <!-- CTAs -->
        <div class="space-y-4 md:flex md:gap-4 md:space-y-0">
          <button @click="toggleEvent"
            class="ps-btn ps-btn-primary w-full !py-4"
          >
            <span class="text-xl leading-none">+</span> New Event
          </button>
          <div v-if="newEvent">
            <NewEventForm @close="toggleEvent" @created="handleNewEventCreated" @customForm="openCustomiseForm"/>
          </div>

          <CustomiseForm v-if="showCustomiseFormModal && selectedEvent" @close="showCustomiseFormModal = false" :eventData="selectedEvent"/>

          <button @click="toggleAnnouncement"
            class="ps-btn ps-btn-ghost w-full !py-4"
          >
            <span class="text-xl leading-none">+</span> New Announcement
          </button>

          <div v-if="newAnnouncement">
            <NewAnnouncementForm
              @close="toggleAnnouncement"
              @created="handleNewAnnouncementCreated"
              :name="operatorDetails.name"
              :club-avatar="operatorAvatarUrl"
            />
          </div>

          <Transition name="fade-backdrop" appear>
            <div v-if="newEvent || newAnnouncement || showCustomiseFormModal" class="fixed inset-0 z-51 bg-ink/45 backdrop-blur-sm"></div>
          </Transition>
        </div>
      </section>

      <!-- RIGHT COLUMN -->
      <section class="lg:col-span-5 space-y-4">
        <h2 class="ps-eyebrow text-teal-deep">Recent Events</h2>
        <div class="ps-card p-6">
          <ul class="divide-y divide-line/15">
            <RecentEvents
              v-for="(ev, i) in recentEvents"
              :key="ev.id || i"
              :id="ev.id"
              :title="ev.title"
              :subtitle="ev.subtitle"
              :date="dateRange(ev.start, ev.end)"
            />
          </ul>
        </div>

        <h2 class="ps-eyebrow mt-8 text-teal-deep">Recent Announcements</h2>
        <div class="ps-card p-6">
          <ul class="divide-y divide-line/15">
            <RecentAnnouncements
              v-for="(a, i) in recentAnnouncements"
              :key="i"
              :title="a.title"
              :date="shortDate(a.date)"
              :excerpt="a.excerpt"
            />
          </ul>
        </div>
      </section>
    </div>

    <CbdEffects v-if="showConfetti" cbd="event-created" @complete="showConfetti = false" />

    <!-- Edit operator picture modal -->
    <Teleport to="body">
      <EditProfilePicture
        v-if="showEdit"
        :initial-src="operatorAvatarUrl"
        @close="onClose"
        @save="onSaveAvatar"
      />
    </Teleport>
  </main>
</template>

<script setup>
import { reactive, computed, onMounted, ref, nextTick } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useToast } from '@/composables/useToast'
import { useModalScrollLock } from '@/composables/useModalScrollLock'
import { apiClient } from '@/utils/api'

import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import ProfileDetails from '@/components/Card/ProfileDetails.vue'
import RecentEvents from '@/components/Card/RecentEvents.vue'
import RecentAnnouncements from '@/components/Card/RecentAnnouncements.vue'
import ClubSummaryCard from '@/components/Card/ClubSummaryCard.vue'
import NewEventForm from "@/components/Modal/NewEventForm.vue"
import NewAnnouncementForm from "@/components/Modal/AnnouncementForm.vue"
import EditProfilePicture from '@/components/Modal/EditProfilePicture.vue'
import CustomiseForm from '@/components/Modal/CustomiseForm.vue'
import CbdEffects from '@/components/Animations/CbdEffects.vue'

const { user, role, loadOnce, updateAvatar } = useAuth()
const { showSuccess, showError } = useToast()

const newEvent = ref(false);
const showConfetti = ref(false);
const newAnnouncement = ref(false);
const showEdit = ref(false);
const showCustomiseFormModal = ref(false);
const selectedEvent = ref(null)

const recentEvents = ref([]);
const recentAnnouncements = ref([]);
const latestEvent = ref({});
const operatorRow = ref(null);
const operatorDetails = reactive({
  name: '',
  email: '',
  cbd: '',
  events_count: 0,
  announcements_count: 0,
  followers_count: 0,
})

onMounted(async () => {
  try {
    await loadOnce();
  } catch (error) {
    console.error('Error loading initial data:', error);
  } finally {
    await loadOperatorDetails();
    await loadRecentEvents();
    await loadRecentAnnouncements();
    await loadLatestEvent();
  }
});

function toggleEvent() { newEvent.value = !newEvent.value; }
function toggleAnnouncement() { newAnnouncement.value = !newAnnouncement.value; }

async function loadOperatorDetails() {
  try {
    const response = await apiClient.get('/operator/profile');
    const op = response[0];
    operatorRow.value = op;
    operatorDetails.name = op.name;
    operatorDetails.email = op.email;
    operatorDetails.cbd = op.cbd;
    operatorDetails.events_count = op.event_count;
    operatorDetails.announcements_count = op.announcement_count;
    operatorDetails.followers_count = op.follower_count;
  } catch (error) {
    console.error('Error fetching operator details:', error);
  }
}

const fallbackAvatar = new URL('../../assets/profile_picture.png', import.meta.url).href;
const operatorAvatarUrl = computed(() => operatorRow.value?.picture || fallbackAvatar);

function onClose() { showEdit.value = false; }

async function onSaveAvatar(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    await apiClient.patch('/operator/profile/edit', formData);

    const dataUrl = await fileToDataURL(file);
    const newPictureUrl = `${dataUrl}#${Date.now()}`;
    operatorRow.value = { ...(operatorRow.value || {}), picture: newPictureUrl };
    updateAvatar(newPictureUrl);
    showSuccess('Operator profile picture updated successfully!');
    showEdit.value = false;
  } catch (e) {
    console.error('Avatar update failed:', e);
    showError('Failed to update operator profile picture');
  }
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function loadRecentEvents() {
  try {
    const response = await apiClient.get('/operator/events/recent?numEvents=3');
    recentEvents.value = response.map(event => ({
      id: event.event_id,
      title: event.title,
      subtitle: event.subheader,
      start: event.start_ts,
      end: event.end_ts,
    }));
  } catch (error) {
    console.error('Error fetching recent events:', error);
  }
}

async function loadRecentAnnouncements() {
  try {
    const response = await apiClient.get('/operator/announcements/recent?numAnnouncements=3');
    const items = Array.isArray(response) ? response : (response?.data && Array.isArray(response.data) ? response.data : []);
    recentAnnouncements.value = items.map(announcement => ({
      title: announcement.title,
      date: announcement.created_at,
      excerpt: announcement.description,
    }));
  } catch (error) {
    console.error('Error fetching recent announcements:', error);
  }
}

async function loadLatestEvent() {
  try {
    const response = await apiClient.get('/operator/events/latest');
    const eventData = Array.isArray(response) ? response[0] : response;
    if (!eventData) { latestEvent.value = {}; return; }
    latestEvent.value = {
      title: eventData.title,
      start_ts: eventData.start_ts,
      end_ts: eventData.end_ts,
      location: eventData.location,
      num_signups: eventData.num_signups,
      num_favourites: eventData.num_favourites,
    };
  } catch (error) {
    console.error('Error fetching latest event:', error);
  }
}

function openCustomiseForm(eventData) {
  selectedEvent.value = eventData;
  nextTick(() => { showCustomiseFormModal.value = true; });
}

async function handleNewEventCreated() {
  try {
    await Promise.all([loadLatestEvent(), loadRecentEvents(), loadOperatorDetails()]);
    showConfetti.value = true;
    showSuccess("Event created — it's live for members and volunteers now");
  } catch(e) {
    console.error('Error refreshing events', e);
  } finally {
    newEvent.value = false;
  }
}

async function handleNewAnnouncementCreated() {
  try {
    await Promise.all([loadRecentAnnouncements(), loadOperatorDetails()]);
  } catch(e) {
    console.error('Error refreshing announcements', e);
  } finally {
    newAnnouncement.value = false;
  }
}

const operatorFields = [
  { key: 'email', label: 'Email' },
  { key: 'cbd', label: 'Focus area' },
  { key: 'events_count', label: 'Number of events', readonly: true },
  { key: 'announcements_count', label: 'Number of announcements', readonly: true },
  { key: 'followers_count', label: 'Number of followers', readonly: true },
]

const dateRange = (s, e) => {
  const sd = new Date(s), ed = new Date(e)
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${fmt(sd)} - ${fmt(ed)}`
}

const shortDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })

const isAnyModalOpen = computed(() => newEvent.value || newAnnouncement.value || showCustomiseFormModal.value || showEdit.value);
useModalScrollLock(isAnyModalOpen);
</script>
