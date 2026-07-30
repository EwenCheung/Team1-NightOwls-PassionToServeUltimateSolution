<template>
  <div class="min-h-screen flex flex-col">
    <main class="flex-1 flex flex-col px-2 sm:px-6 lg:px-40 py-6 relative">
      <div class="bg-white rounded-3xl shadow-lg overflow-hidden flex-1">
        <div class="bg-purple-500 p-2 sm:p-3 lg:p-6 text-white flex justify-between items-center">
          <div class="flex items-center space-x-4">
            <button @click="navigateMonth('prev')" class="p-2 hover:bg-white/20 rounded-full"><</button>
            <h2 class="text-2xl font-bold">
              {{ currentDate.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' }) }}
            </h2>
            <button @click="navigateMonth('next')" class="p-2 hover:bg-white/20 rounded-full">></button>
          </div>

          <div class="flex items-center space-x-3">
            <button
              v-if="canAddImport"
              @click="$emit('import-calendar')"
              class="hidden md:block bg-white text-black hover:bg-pink-200 px-5 py-2 rounded-full font-medium transition"
            >
              Import
            </button>

            <button
              v-if="canAddExport"
              @click="exportCalendar"
              class="hidden md:block bg-white text-black hover:bg-pink-200 px-5 py-2 rounded-full font-medium transition"
              :disabled="exporting"
            >
              <span v-if="exporting">Exporting…</span>
              <span v-else>Export</span>
            </button>

            <button
              v-if="canAddEvent"
              @click="$emit('add-event')"
              class="hidden md:block bg-white text-black hover:bg-pink-200 px-5 py-2 rounded-full font-medium transition"
            >
              + New Event
            </button>
          </div>
        </div>

        <div class="grid grid-cols-7">
          <div v-for="day in dayNames" :key="day" class="p-2 text-center font-semibold text-gray-600 text-sm border-b">
            {{ day }}
          </div>

          <div v-for="i in firstDay" :key="'empty-' + i" class="p-2 md:h-[160px] lg:h-[180px] border border-gray-100"></div>

          <div
            v-for="day in daysInMonth"
            :key="day"
            class="p-2 border border-gray-100 flex flex-col min-h-[120px] md:min-h-[160px] lg:min-h-[180px]"
          >
            <div class="text-sm font-medium text-gray-800 mb-1">{{ day }}</div>

            <div class="flex-1 flex flex-col space-y-1 overflow-hidden">
              <div
                v-for="event in getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day)).slice(0,eventLimit)"
                :key="event.id"
                class="cursor-pointer group animate-fade-in"
                @click.stop="$emit('view-event', event)"
              >
                <!-- desktop/tablet pill -->
                <div
                  class="hidden md:flex items-center text-[0.55rem] lg:text-xs px-1 rounded truncate hover:scale-105"
                  :class="event.startDate !== event.endDate
                    ? (colorMap[event.color] || 'bg-gray-200 text-gray-800 md:py-0.5 py-1.5')
                    : 'bg-transparent text-gray-800 md:py-0.5'"
                >
                  <span
                    v-if="event.startDate === event.endDate"
                    class="w-2 h-2 rounded-full mr-1 flex-shrink-0"
                    :class="colorMap[event.color]"
                  ></span>
                  <span class="truncate">{{ shouldShowStartTime(event, day) ? event.startTime + ' - ' : '' }}{{ event.title }}</span>
                </div>

                <!-- mobile tag -->
                <div
                  class="flex md:hidden text-[0.5rem] px-1 rounded truncate hover:scale-105"
                  :class="colorMap[event.color] || 'bg-gray-200 text-gray-800'"
                >
                  <span class="truncate">{{ event.title }}</span>
                </div>
              </div>
            </div>

            <div
              v-if="getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day)).length > eventLimit"
              class="text-[0.6rem] lg:text-xs text-gray-500 mt-1 cursor-pointer"
              @click.stop="$emit('day-events', new Date(currentDate.getFullYear(), currentDate.getMonth(), day))"
            >
              +{{ getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day)).length - eventLimit }} more
            </div>
          </div>
        </div>
      </div>

      <!-- Mobile actions: Upload & New -->
      <div class="md:hidden fixed bottom-6 right-6 flex flex-col gap-3">
        <div v-if="canAddImport">
          <!-- Upload (mobile) -->
          <button
            @click="$emit('import-calendar')"
            class="bg-white text-black border border-purple-300 rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:bg-pink-50 transition"
            aria-label="Upload calendar"
            title="Upload calendar"
          >
            <!-- upload / arrow-up-tray icon -->
            <svg xmlns="http://www.w3.org/2000/svg" class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <!-- tray -->
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5"/>
              <!-- arrow down -->
              <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 13.5 12 18m0 0 4.5-4.5M12 18V6"/>
            </svg>
          </button>
        </div>
        <div v-if="canAddExport">
          <!--Export Calendar-->
          <button
            @click="exportCalendar"  
            class="bg-white text-black border border-purple-300 rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:bg-pink-50 transition"
            aria-label="Export calendar"
            title="Export calendar"
            :disabled="exporting"
          >
            <!-- upload / arrow-up-tray icon -->
            <svg xmlns="http://www.w3.org/2000/svg" class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <!-- tray -->
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5"/>
              <!-- arrow up -->
              <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 10.5 12 6m0 0 4.5 4.5M12 6v12"/>
            </svg>
          </button>
        </div>
          <div v-if="canAddEvent">
          <!-- New event (mobile) -->
          <button
            @click="$emit('add-event')"
            class="bg-purple-400 text-black rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:bg-purple-500 transition"
            aria-label="Add event"
            title="Add event"
          >
            +
          </button>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { useWindowSize } from '@vueuse/core';

const props = defineProps({
  events: { type: Array, default: () => [] },
  canAddImport: { type: Boolean, default: false },
  canAddExport: { type: Boolean, default: false },
  canAddEvent: { type: Boolean, default : false },
  showTime: { type: Boolean, default: true },
  currentDate: { type: Date, default: () => new Date() }
});

const emit = defineEmits(['import-calendar','add-event','view-event','day-events', 'next-month', 'prev-month']);

const { showSuccess, showError } = useToast();
const exporting = ref(false);
const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const daysInMonth = computed(() => new Date(props.currentDate.getFullYear(), props.currentDate.getMonth() + 1, 0).getDate());
const firstDay = computed(() => new Date(props.currentDate.getFullYear(), props.currentDate.getMonth(), 1).getDay());


const colorMap = {
  event: "bg-pink-300 md:py-0.5",
  official_event: "bg-blue-300 md:py-0.5",
  unofficial_event: "bg-purple-300 md:py-0.5",
};

const { width } = useWindowSize();

const eventLimit = computed(() => {
  return width.value >= 768 ? 5 : 3;
});

function navigateMonth(direction) {
  direction === 'next' ? emit('next-month') : emit('prev-month')
}

function getEventsForDate(date) {
  const dateStr = date.toLocaleDateString('en-CA'); // yyyy-mm-dd (CONSISTENT)
  return props.events
    .filter(e => e.startDate <= dateStr && e.endDate >= dateStr)
    .sort((a, b) => {
      const aIsMultiDay = a.startDate !== a.endDate;
      const bIsMultiDay = b.startDate !== b.endDate;

      if (aIsMultiDay && !bIsMultiDay) return -1;
      if (!aIsMultiDay && bIsMultiDay) return 1;

      return a.startTime.localeCompare(b.startTime);
    });
}

function shouldShowStartTime(event, day) {
  if (!props.showTime) return false;
  const currentDateStr = new Date(props.currentDate.getFullYear(), props.currentDate.getMonth(), day)
    .toLocaleDateString('en-CA');
  return event.startDate === currentDateStr;
}

// exporting calendar
async function exportCalendar() {
  if (exporting.value) return;
  exporting.value = true;

  const { user, loadOnce } = useAuth();
  await loadOnce();

  if (!user.value) {
    showError('You must be logged in to export your calendar.');
    exporting.value = false;
    return;
  }
  const role = user.value?.role;
  const exportPath =
    role === 'operator'
      ? '/operator/events/export'
      : '/beneficiary/events/export';

  try {
    const rawRes = await apiClient.getBlob(exportPath);
    const blob = await rawRes.blob();

    // Extract filename from Content-Disposition header, fallback to default
    const contentDisposition = rawRes.headers.get('Content-Disposition');
    const filenameMatch = contentDisposition?.match(/filename[^;=\n]*=(['"]?)([^'";\n]*)\1/);
    const filename = filenameMatch?.[2] || 'calendar.ics';

    // Create download link and trigger download
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    // Clean up
    URL.revokeObjectURL(url);

    showSuccess('Calendar exported successfully!');
  } catch (e) {
    console.error('Export failed:', e);
    showError(e?.message || 'Could not export calendar.');
  } finally {
    exporting.value = false;
  }
}
</script>

<style scoped>
@keyframes fade-in {
  from {
    opacity: 0;
    transform: scale(0.9)
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-fade-in {
  animation: fade-in 0.4s ease-in-out;
}
</style>