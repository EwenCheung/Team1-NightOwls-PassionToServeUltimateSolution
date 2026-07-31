<template>
  <div class="min-h-screen flex flex-col">
    <main class="flex-1 flex flex-col px-2 sm:px-6 lg:px-40 py-6 relative">
      <div class="bg-white rounded-3xl shadow-lg overflow-hidden flex-1">
        <div class="bg-purple-600 p-3 sm:p-4 lg:p-6 text-white flex flex-wrap gap-3 justify-between items-center">
          <div class="flex items-center gap-1 sm:gap-2">
            <button
              @click="navigateMonth('prev')"
              class="inline-flex items-center justify-center w-12 h-12 hover:bg-white/20 rounded-full"
              :aria-label="t('calendar.prevMonth')"
            >
              <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 class="text-xl sm:text-2xl font-bold whitespace-nowrap">
              {{ monthLabel }}
            </h2>
            <button
              @click="navigateMonth('next')"
              class="inline-flex items-center justify-center w-12 h-12 hover:bg-white/20 rounded-full"
              :aria-label="t('calendar.nextMonth')"
            >
              <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div class="flex items-center gap-2 sm:gap-3">
            <!-- List / Month toggle. Defaults to list on small screens,
                 where a 7-column grid leaves ~50px per day and truncates
                 every event title to a few characters. -->
            <div class="flex rounded-full bg-white/15 p-1">
              <button
                @click="viewMode = 'list'"
                class="min-h-[40px] px-4 rounded-full text-sm font-medium transition"
                :class="viewMode === 'list' ? 'bg-white text-purple-700' : 'text-white hover:bg-white/10'"
              >
                {{ t('calendar.listView') }}
              </button>
              <button
                @click="viewMode = 'month'"
                class="min-h-[40px] px-4 rounded-full text-sm font-medium transition"
                :class="viewMode === 'month' ? 'bg-white text-purple-700' : 'text-white hover:bg-white/10'"
              >
                {{ t('calendar.monthView') }}
              </button>
            </div>
            <button
              v-if="canAddImport"
              @click="$emit('import-calendar')"
              class="hidden md:block bg-white text-black hover:bg-pink-200 px-5 min-h-[48px] rounded-full font-medium transition"
            >
              Import
            </button>

            <button
              v-if="canAddExport"
              @click="exportCalendar"
              class="hidden md:block bg-white text-black hover:bg-pink-200 px-5 min-h-[48px] rounded-full font-medium transition"
              :disabled="exporting"
            >
              <span v-if="exporting">Exporting…</span>
              <span v-else>Export</span>
            </button>

            <button
              v-if="canAddEvent"
              @click="$emit('add-event')"
              class="hidden md:block bg-white text-black hover:bg-pink-200 px-5 min-h-[48px] rounded-full font-medium transition"
            >
              + New Event
            </button>
          </div>
        </div>

        <!-- ══ Agenda / list view ══════════════════════════════════════ -->
        <div v-if="viewMode === 'list'" class="p-4 sm:p-6">
          <div v-if="groupedDays.length === 0" class="py-16 text-center">
            <svg class="w-12 h-12 mx-auto text-gray-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M3 10h18M8 3v4M16 3v4" stroke-linecap="round" />
            </svg>
            <p class="text-base text-gray-500">{{ t('calendar.noEventsMonth') }}</p>
          </div>

          <div v-else class="space-y-6">
            <div v-for="group in groupedDays" :key="group.dateStr">
              <div class="flex items-baseline gap-2 mb-2">
                <h3 class="text-lg font-semibold" :class="group.isToday ? 'text-purple-700' : 'text-gray-900'">
                  {{ group.dayLabel }}
                </h3>
                <span v-if="group.isToday" class="text-sm font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                  {{ t('calendar.today') }}
                </span>
              </div>

              <ul class="space-y-2">
                <li v-for="event in group.events" :key="event.id + '-' + group.dateStr">
                  <button
                    @click="$emit('view-event', event)"
                    class="w-full text-left rounded-xl border border-gray-200 hover:border-purple-300 hover:bg-purple-50/50 p-4 min-h-[48px] transition-colors flex gap-3"
                  >
                    <span class="w-1.5 rounded-full shrink-0" :class="barColor(event)"></span>
                    <span class="flex-1 min-w-0">
                      <span class="block text-base font-medium text-gray-900">{{ event.title }}</span>
                      <span class="block text-sm text-gray-600 mt-0.5">
                        {{ event.startDate !== event.endDate ? t('calendar.allDay') : event.startTime + (event.endTime ? ' – ' + event.endTime : '') }}
                      </span>
                      <span v-if="event.location" class="block text-sm text-gray-500 mt-0.5 truncate">
                        {{ event.location }}
                      </span>
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- ══ Month grid view ═════════════════════════════════════════ -->
        <div v-else class="grid grid-cols-7">
          <div v-for="day in dayNames" :key="day" class="p-2 text-center font-semibold text-gray-600 text-sm border-b">
            {{ day }}
          </div>

          <div v-for="i in firstDay" :key="'empty-' + i" class="p-2 md:h-[160px] lg:h-[180px] border border-gray-100 bg-gray-50/50"></div>

          <div
            v-for="day in daysInMonth"
            :key="day"
            class="p-2 border border-gray-100 flex flex-col min-h-[120px] md:min-h-[160px] lg:min-h-[180px]"
            :class="isToday(day) ? 'bg-purple-50 ring-2 ring-inset ring-purple-400' : ''"
          >
            <div class="mb-1">
              <span
                class="inline-flex items-center justify-center text-sm font-semibold rounded-full w-7 h-7"
                :class="isToday(day) ? 'bg-purple-600 text-white' : 'text-gray-800'"
              >{{ day }}</span>
            </div>

            <div class="flex-1 flex flex-col space-y-1 overflow-hidden">
              <div
                v-for="event in getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day)).slice(0,eventLimit)"
                :key="event.id"
                class="cursor-pointer group animate-fade-in"
                @click.stop="$emit('view-event', event)"
              >
                <div
                  class="flex items-center gap-1 text-xs px-1.5 py-1 rounded truncate hover:bg-purple-100"
                  :class="event.startDate !== event.endDate ? barColorSoft(event) : 'text-gray-800'"
                >
                  <span
                    v-if="event.startDate === event.endDate"
                    class="w-2 h-2 rounded-full shrink-0"
                    :class="barColor(event)"
                  ></span>
                  <span class="truncate">{{ shouldShowStartTime(event, day) ? event.startTime + ' ' : '' }}{{ event.title }}</span>
                </div>
              </div>
            </div>

            <button
              v-if="getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day)).length > eventLimit"
              class="text-xs text-purple-700 font-medium mt-1 text-left hover:underline"
              @click.stop="$emit('day-events', new Date(currentDate.getFullYear(), currentDate.getMonth(), day))"
            >
              {{ t('calendar.more', { count: getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day)).length - eventLimit }) }}
            </button>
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
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { apiClient } from '@/utils/api';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { useWindowSize } from '@vueuse/core';

const { t } = useI18n();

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


const { width } = useWindowSize();

const eventLimit = computed(() => {
  return width.value >= 768 ? 5 : 3;
});

// Default to the agenda list on phones — a 7-column grid gives each day
// roughly 50px there, which truncates every event title. Desktop keeps
// the month overview, which operators rely on for planning.
const viewMode = ref(width.value < 768 ? 'list' : 'month');

// Follow the breakpoint if the window is resized across it, but only
// until the user makes their own choice.
const userChoseView = ref(false);
watch(viewMode, () => { userChoseView.value = true });
watch(width, (w) => {
  if (userChoseView.value) return;
  viewMode.value = w < 768 ? 'list' : 'month';
});

const monthLabel = computed(() =>
  props.currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
);

const todayStr = new Date().toLocaleDateString('en-CA');

function isToday(day) {
  const d = new Date(props.currentDate.getFullYear(), props.currentDate.getMonth(), day);
  return d.toLocaleDateString('en-CA') === todayStr;
}

// Stable colour per event so the same event keeps its colour across
// views and reloads. The old implementation keyed off `event.color`,
// which the beneficiary pages never set, so everything rendered grey.
const PALETTE = [
  'bg-purple-500', 'bg-blue-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-pink-500', 'bg-cyan-500',
];
const PALETTE_SOFT = [
  'bg-purple-100 text-purple-900', 'bg-blue-100 text-blue-900', 'bg-emerald-100 text-emerald-900',
  'bg-amber-100 text-amber-900', 'bg-pink-100 text-pink-900', 'bg-cyan-100 text-cyan-900',
];

function paletteIndex(event) {
  const key = String(event.id ?? event.title ?? '');
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return hash % PALETTE.length;
}
function barColor(event) {
  return PALETTE[paletteIndex(event)];
}
function barColorSoft(event) {
  return PALETTE_SOFT[paletteIndex(event)];
}

// Agenda view: every day in the current month that has at least one
// event, each with its events, sorted chronologically.
const groupedDays = computed(() => {
  const year = props.currentDate.getFullYear();
  const month = props.currentDate.getMonth();
  const total = new Date(year, month + 1, 0).getDate();
  const groups = [];

  for (let day = 1; day <= total; day++) {
    const date = new Date(year, month, day);
    const events = getEventsForDate(date);
    if (events.length === 0) continue;
    const dateStr = date.toLocaleDateString('en-CA');
    groups.push({
      dateStr,
      isToday: dateStr === todayStr,
      dayLabel: date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }),
      events,
    });
  }
  return groups;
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