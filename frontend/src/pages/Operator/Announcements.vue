<template>
  <Header v-if="!loadingUser" />
  <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8 text-red-600">
    {{ authError }}
  </div>

  <div v-else class="flex justify-center px-12 py-6">
    <div class="w-full max-w-7xl">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-xl">My Announcements</h3>

        <button
          @click="createAnnouncement"
          class="bg-purple-600 text-white p-3 md:px-4 md:py-2 md:rounded-lg rounded-full shadow-md md:shadow-none flex items-center justify-center md:gap-2 hover:bg-purple-700 transition"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span class="hidden md:inline">New Announcement</span>
        </button>
      </div>
      <div class="mb-2">
        <span v-if="events.length > 0">
          <p class="text-sm font-light">Showing {{events.length}} out of {{ totalResults }} announcements — Page {{ currentPage }} of {{totalPages}}</p>
        </span>
      </div>

      <div v-if="events.length === 0" class="text-center py-16">
        <p class="text-gray-500 text-lg">No announcements created yet</p>
        <p class="text-gray-400 text-sm mt-2">Click "New Announcement" to create your first announcement</p>
      </div>

      <TransitionGroup tag="div" name="fade" appear>
        <AnnouncementCard
          v-for="event in pagedEvents"
          :key="event.id"
          :title="event.title"
          :image="event.photo"
          :organizer="event.organizer"
          :avatarUrl="avatarUrl"
          :postedAt="event.created_at"
          :body="event.description"
          :status="event.type"
          :audience="event.audience"
          :edit="true"
          :announcementId="event.id"
          :eventId="event.event_id"
          :readCount="readStats[event.id]?.readCount ?? null"
          :reach="readStats[event.id]?.reach ?? null"
          @edit="openEditModal"
          @delete="confirmDelete"
          class="mb-3"
        />
      </TransitionGroup>

      <div class="mt-6 flex items-center justify-center gap-2">
        <button class="px-3 py-1 rounded border disabled:opacity-40" :disabled="currentPage === 1" @click="currentPage--">Prev</button>
        <button v-for="p in totalPages" :key="p" class="px-3 py-1 rounded border"
          :class="p === currentPage ? 'bg-purple-600 text-white border-purple-600' : 'bg-white border-gray-300 text-gray-700'"
          @click="goTo(p)">{{ p }}</button>
        <button class="px-3 py-1 rounded border disabled:opacity-40" :disabled="currentPage === totalPages" @click="currentPage++">Next</button>
      </div>
    </div>
  </div>

<Teleport to="body">
  <AnnouncementForm
    v-if="showCreateModal"
    :name="displayName"
    :avatarUrl="avatarUrl"
    :existingData="editingAnnouncement"
    @close="closeCreateModal"
    @created="handleCreated"
  />
</Teleport>

<Transition name="fade-backdrop" appear>
  <div v-if="showCreateModal" class="fixed inset-0 z-51 bg-black/30"></div>
</Transition>

<Teleport to="body">
  <div v-if="showDeleteModal" class="fixed inset-0 z-[100] flex items-center justify-center" @click="cancelDelete">
    <div class="absolute inset-0 bg-black/50"></div>
    <div class="relative bg-white rounded-lg shadow-xl p-6 max-w-md mx-4" @click.stop>
      <h3 class="text-lg font-semibold mb-2">Delete Announcement</h3>
      <p class="text-gray-600 mb-6">Are you sure you want to delete "{{ announcementToDelete?.title }}"? This action cannot be undone.</p>
      <div class="flex gap-3 justify-end">
        <button @click="cancelDelete" class="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">Cancel</button>
        <button @click="deleteAnnouncement" class="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700">Delete</button>
      </div>
    </div>
  </div>
</Teleport>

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
import AnnouncementCard from '@/components/Card/AnnouncementCard.vue';
import Header from '@/components/Header/Header.vue';
import AnnouncementForm from '@/components/Modal/AnnouncementForm.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { ref, watch, onMounted, onBeforeUnmount, computed } from 'vue';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { useModalScrollLock } from '@/composables/useModalScrollLock';
import ConfirmUnregisterModal from "@/components/Modal/ConfirmUnregisterModal.vue";

const { loading: loadingUser, error: authError, displayName, avatarUrl, loadOnce } = useAuth();
const { showSuccess, showError } = useToast();
const perPage = 4
const currentPage = ref(1);
const loading = ref(false);
const errorMsg = ref('')
const events = ref([]);
const pagedEvents = events;
const totalResults = ref(0);
const totalPages = ref(1)

// announcement_id -> { readCount, reach }. Fetched for ALL of this
// operator's announcements in one call rather than per page, because it's a
// single cheap query and paging shouldn't re-hit it.
const readStats = ref({});

const confirmVisible = ref(false);
const confirmTitle = ref('');
const confirmMessage = ref('');
const showCancelButton = ref(true);
const confirmButtonText = ref('Yes');
const cancelButtonText = ref('No');
let confirmResolve = null;

const showCreateModal = ref(false);
const editingAnnouncement = ref(null);
const showDeleteModal = ref(false);
const announcementToDelete = ref(null);

function showAlert(message, title = 'Alert') {
  confirmTitle.value = title; confirmMessage.value = message;
  confirmButtonText.value = 'Ok'; cancelButtonText.value = '';
  confirmVisible.value = true; showCancelButton.value = false;
  return new Promise((resolve) => { confirmResolve = () => resolve(true); });
}

function handleConfirm() { confirmVisible.value = false; if (confirmResolve) confirmResolve(true); }
function handleCancel() { confirmVisible.value = false; if (confirmResolve) confirmResolve(false); }

onMounted(async () => {
  try { await loadOnce(); } catch {}
  finally { await getAnnouncements(); }
})

async function getAnnouncements() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await apiClient.get(`/operator/announcements?page=${currentPage.value}&numPerPage=${perPage}`);
    const {
      data = Array.isArray(res) ? res : [],
      totalPages: tp = 1,
      page: apiPage = currentPage.value,
      total: totalRes = Array.isArray(res) ? data.length : res.total,
    } = Array.isArray(res) ? { data: res, totalPages: 1, page: currentPage.value } : res;
    events.value = normalize(data);
    totalPages.value = Math.max(1, Number(tp));
    totalResults.value = Number(totalRes);
    const p = Number(apiPage);
    if (!Number.isNaN(p) && p !== currentPage.value) currentPage.value = p;
  } catch (e) {
    errorMsg.value = e?.message || 'Failed to load announcements';
    showError('Failed to load announcements');
  } finally { loading.value = false; }
  // Deliberately not awaited by the caller and never allowed to throw: the
  // list must still render if the stats endpoint is unavailable.
  loadReadStats();
}

async function loadReadStats() {
  try {
    const res = await apiClient.get('/operator/announcements/read-stats');
    readStats.value = res?.stats ?? {};
  } catch {
    readStats.value = {};
  }
}

watch([currentPage, totalPages], () => {
  if (currentPage.value > totalPages.value) currentPage.value = totalPages.value;
  if (currentPage.value < 1) currentPage.value = 1;
  getAnnouncements();
  window.scrollTo(0, 0);
})

function goTo(p) { if (p >= 1 && p <= totalPages.value) currentPage.value = p; }

function prettyType(t) {
  switch ((t || '').toLowerCase()) {
    case 'cancelled': return 'Cancelled';
    case 'rescheduled': return 'Rescheduled';
    case 'update': return 'Update';
    case 'new_event': return 'New Event';
    default: return '';
  }
}

function normalize(list) {
  return list.map(r => ({
    id: r.announcement_id ?? r.id, title: r.title, description: r.description,
    type: prettyType(r.type), audience: r.audience || '', photo: r.poster || '',
    organizer: displayName.value || '', created_at: r.created_at, event_id: r.event_id,
  }));
}

function createAnnouncement() { editingAnnouncement.value = null; showCreateModal.value = true; }
function openEditModal(announcementData) { editingAnnouncement.value = announcementData; showCreateModal.value = true; }
function closeCreateModal() { showCreateModal.value = false; editingAnnouncement.value = null; }

async function handleCreated() {
  closeCreateModal();
  currentPage.value = 1;
  await getAnnouncements();
}

function confirmDelete(announcementData) { announcementToDelete.value = announcementData; showDeleteModal.value = true; }
function cancelDelete() { showDeleteModal.value = false; announcementToDelete.value = null; }

async function deleteAnnouncement() {
  if (!announcementToDelete.value?.id) return;
  try {
    await apiClient.delete(`/operator/announcements/delete?announcementID=${announcementToDelete.value.id}`)
    showDeleteModal.value = false;
    announcementToDelete.value = null;
    await getAnnouncements()
    showSuccess('Announcement deleted successfully!')
  } catch (error) {
    console.error('Failed to delete announcement:', error);
    showError('Failed to delete announcement');
  }
}

const isAnyModalOpen = computed(() => showCreateModal.value || confirmVisible.value || showDeleteModal.value);
useModalScrollLock(isAnyModalOpen);

function trapEsc(e) {
  if (e.key === 'Escape') {
    if (showDeleteModal.value) { cancelDelete(); e.preventDefault(); e.stopPropagation(); }
  }
}
onMounted(() => document.addEventListener('keydown', trapEsc, true));
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc, true));
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: scale(0.95); }
.fade-enter-to, .fade-leave-from { opacity: 1; transform: scale(1); }
</style>
