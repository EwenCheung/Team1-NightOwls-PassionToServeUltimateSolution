<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="max-w-7xl mx-auto px-4 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="max-w-7xl mx-auto px-4 mt-8 text-coral-deep">
    {{ authError }}
  </div>

  <div v-else-if="errorMsg" class="max-w-7xl mx-auto px-4 mt-8 text-coral-deep">
    {{ errorMsg }}
  </div>

  <div v-else>
    <div class="max-w-7xl mx-auto px-4 mt-4">
    <RouterLink v-if="role === 'operator'"
      :to="{ name: 'operatorevents' }"
      class="ps-btn ps-btn-ghost">
      <span aria-hidden="true">←</span> Back to My Events
    </RouterLink>
  </div>

  <div class="max-w-7xl mx-auto p-4">
  <ClubSelectEvent @update:selected="store.setEvent($event)" :only-with-signups="true" />
    <div class="grid gap-4 lg:grid-cols-[1fr_600px]">
      <section class="ps-card p-4">
        <div class="ps-dots relative flex min-h-[240px] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-line/12 bg-canvas-deep/50">
          <div id="qr-scanner" class="relative w-full max-w-[500px]"></div>
        </div>

        <div class="mt-4 flex items-center gap-3">
          <button v-if="canFlip" @click="flipCamera" class="ps-btn ps-btn-ghost">Flip camera</button>
          <span class="ps-eyebrow ml-auto">{{ currentDateTime }}</span>
        </div>
      </section>

      <section class="ps-card p-5">
        <h1 class="ps-display mb-2 text-center text-[clamp(1.75rem,5vw,2.75rem)]">{{ store.selectedEvent?.title || 'Attendance' }}</h1>
        <div class="overflow-x-auto">
          <table class="ps-table w-full table-auto">
            <thead>
              <tr>
                <th v-for="header in ['ID', 'Name', 'Time']" :key="header">{{ header }}</th>
                <th><span class="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, idx) in scanned" :key="row.id + '-' + idx">
                <!-- Written out rather than looped: three fixed columns of
                     heterogeneous data. The loop keyed on the cell's own
                     value, so a row whose id happened to equal its time
                     produced duplicate sibling keys and Vue could reuse the
                     wrong <td> on update. -->
                <td>{{ row.id }}</td>
                <td>{{ row.name }}</td>
                <td>{{ row.time }}</td>
                <td>
                    <div class="flex h-full items-center justify-center">
                        <button @click="deleteRecord(row.id)" class="ps-btn-circle !h-9 !w-9" :aria-label="`Remove ${row.name}`">✕</button>
                    </div>
                </td>
              </tr>
              <tr v-if="scanned.length === 0">
                <td colspan="4" class="!py-8 text-center">
                  <span class="ps-eyebrow">Waiting for the first scan</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
  </div>
</template>

<script setup>
import Header from '@/components/Header/Header.vue';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue';
import { Html5Qrcode } from 'html5-qrcode';
import ClubSelectEvent from '@/components/Button/ClubSelectEvent.vue';
import { useEventStore } from '@/stores/useEventStore';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { apiClient } from '@/utils/api';
import { useRoute } from 'vue-router';

const { role, loading: loadingUser, error: authError } = useAuth();
const { showSuccess, showError, showInfo } = useToast();
const store = useEventStore();
const route = useRoute();

const html5QrCode = ref(null);
const cameras = ref([]);
const selectedCameraId = ref(null);
const scanned = ref([]);
const scannedSet = ref(new Set());
const canFlip = computed(() => cameras.value.length > 1);
const errorMsg = ref('');

const SCAN_COOLDOWN_MS = 2000;
const QR_SCANNER_SCALE = 0.75;
const MIN_QR_SIZE = 50;
const MAX_QR_SIZE = 250;
const TOAST_DEFAULT_DURATION = 2000;
const TOAST_ERROR_DURATION = 3000;

const isScanning = ref(false);
const currentLoadingEventId = ref(null);
const isLoadingBeneficiaries = ref(false);

const currentDateTime = ref('');
const timeTicker = ref(null);

function formatTime(date = new Date()) {
  return date.toLocaleTimeString(undefined, { hour12: false });
}

function findBeneficiaryById(beneficiaryId) {
  return store.registeredBeneficiaries?.find(b => String(b.id) === String(beneficiaryId));
}

const attendanceApi = {
  markPresent: (beneficiaryID, eventID) =>
    apiClient.patch('/operator/attendance/present', { beneficiaryID, eventID }),
  markAbsent: (beneficiaryID, eventID) =>
    apiClient.patch('/operator/attendance/absent', { beneficiaryID, eventID })
};

function updateDateTime() {
  const now = new Date();
  const date = now.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  currentDateTime.value = `${date} ${formatTime(now)}`;
}

function showToast(message, type = 'info', ms = TOAST_DEFAULT_DURATION) {
  if (type === 'success') showSuccess(message, ms);
  else if (type === 'error') showError(message, ms);
  else showInfo(message, ms);
}

function getQrBoxSize() {
  const scannerElement = document.getElementById('qr-scanner');
  if (!scannerElement) return MAX_QR_SIZE;
  const size = Math.floor(scannerElement.clientWidth * QR_SCANNER_SCALE);
  return Math.min(Math.max(size, MIN_QR_SIZE), MAX_QR_SIZE);
}

async function startScanner(cameraId = null) {
  const elementId = 'qr-scanner';
  html5QrCode.value = new Html5Qrcode(elementId);
  const config = { fps: 10, qrbox: getQrBoxSize(), aspectRatio: window.innerWidth < 768 ? 1 : 16/16 };
  try {
    await html5QrCode.value.start(
      { deviceId: { exact: cameraId } }, config,
      (decodedText) => onScanSuccess(decodedText), () => {}
    );
  } catch (err) {
    console.error('Camera error:', err);
    showToast('Unable to access camera', 'error', 3000);
  }
}

async function loadCameras() {
  try {
    const devices = await Html5Qrcode.getCameras();
    cameras.value = devices.map((d) => ({ id: d.id, label: d.label || 'Camera' }));
    if (cameras.value.length) selectedCameraId.value = cameras.value[0].id;
  } catch (e) {
    showToast('No cameras found. Please check permissions or try again.', 'error');
  }
}

function flipCamera() {
  if (!cameras.value.length) return;
  const idx = cameras.value.findIndex((c) => c.id === selectedCameraId.value);
  const next = cameras.value[(idx + 1) % cameras.value.length];
  selectedCameraId.value = next.id;
  html5QrCode.value?.stop().then(() => startScanner(selectedCameraId.value));
}

async function onScanSuccess(decodedText) {
  if (isScanning.value) return;
  if (!store.selectedEvent?.event_id) {
    showToast('Please select an event first', 'error', TOAST_ERROR_DURATION);
    return;
  }
  const idMatch = decodedText.match(/(\d{3,})/);
  const beneficiaryID = idMatch ? idMatch[1] : null;
  if (!beneficiaryID) { showToast('Invalid QR code format', 'error', TOAST_ERROR_DURATION); return; }

  const beneficiary = findBeneficiaryById(beneficiaryID);
  if (!beneficiary) {
    showToast(`Beneficiary ${beneficiaryID} is not registered for this event`, 'error', TOAST_ERROR_DURATION);
    return;
  }
  if (scannedSet.value.has(beneficiaryID)) { showToast('Already scanned', 'info'); return; }

  isScanning.value = true;
  try {
    await attendanceApi.markPresent(beneficiary.id, store.selectedEvent.event_id);
    scannedSet.value.add(beneficiaryID);
    scanned.value.unshift({ id: beneficiaryID, name: beneficiary.name || beneficiaryID, time: formatTime() });
    showToast('Scanned successfully', 'success');
  } catch (error) {
    console.error('Failed to record attendance:', error);
    showToast(error.response?.data?.error || error.message || 'Failed to record attendance', 'error', TOAST_ERROR_DURATION);
  } finally {
    setTimeout(() => { isScanning.value = false; }, SCAN_COOLDOWN_MS);
  }
}

async function deleteRecord(beneficiaryId) {
  if (!store.selectedEvent?.event_id) { showToast('Please select an event first', 'error'); return; }
  const beneficiary = findBeneficiaryById(beneficiaryId);
  if (!beneficiary) { showToast('Beneficiary not found', 'error'); return; }
  try {
    await attendanceApi.markAbsent(beneficiary.id, store.selectedEvent.event_id);
    scannedSet.value.delete(beneficiaryId);
    scanned.value = scanned.value.filter(row => row.id !== beneficiaryId);
    showToast('Record deleted', 'success');
  } catch (error) {
    console.error('Failed to remove attendance:', error);
    showToast(error.response?.data?.error || error.message || 'Failed to remove attendance', 'error', TOAST_ERROR_DURATION);
  }
}

async function loadRegisteredBeneficiaries() {
  if (!store.selectedEvent?.event_id) return;
  const eventId = store.selectedEvent.event_id;
  if (isLoadingBeneficiaries.value && currentLoadingEventId.value === eventId) return;
  currentLoadingEventId.value = eventId;
  isLoadingBeneficiaries.value = true;
  scannedSet.value.clear();
  scanned.value = [];
  try {
    await store.getStudentsRegistered(eventId);
    if (store.selectedEvent?.event_id !== eventId || currentLoadingEventId.value !== eventId) return;
    const presentBeneficiaries = store.registeredBeneficiaries.filter(b => b.present === true);
    presentBeneficiaries.forEach(b => {
      scannedSet.value.add(String(b.id));
      scanned.value.push({
        id: String(b.id),
        name: b.name,
        time: b.attendance_updated ? formatTime(new Date(b.attendance_updated)) : ''
      });
    });
  } catch (error) {
    console.error('Failed to load registered beneficiaries:', error);
  } finally {
    if (currentLoadingEventId.value === eventId) isLoadingBeneficiaries.value = false;
  }
}

watch(() => store.selectedEvent?.event_id, async (newEventId) => {
  if (newEventId) await loadRegisteredBeneficiaries();
}, { immediate: true });

onMounted(async () => {
  updateDateTime();
  timeTicker.value = setInterval(updateDateTime, 1000);
  await new Promise(resolve => setTimeout(resolve, 100));
  const eventIdFromRoute = route.query.eventId;
  if (eventIdFromRoute) {
    if (store.allEvents.length === 0) await store.loadAllEvents();
    const targetEvent = store.allEvents.find(
      e => String(e.event_id) === String(eventIdFromRoute) || String(e.id) === String(eventIdFromRoute)
    );
    if (targetEvent) store.setEvent(targetEvent);
  }
  await loadCameras();
  if (cameras.value.length) startScanner(selectedCameraId.value);
});

onBeforeUnmount(async () => {
  if (timeTicker.value) clearInterval(timeTicker.value);
  if (html5QrCode.value) await html5QrCode.value.stop();
});
</script>
