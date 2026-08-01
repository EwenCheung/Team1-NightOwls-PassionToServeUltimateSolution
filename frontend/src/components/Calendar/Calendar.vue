<template>
  <div class="min-h-screen flex flex-col">
    <main class="flex-1 flex flex-col px-2 sm:px-6 lg:px-40 py-6 relative">
      <div class="ps-card flex-1 overflow-hidden !rounded-[1.75rem]">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b-2 border-line bg-brand-deep p-3 text-white sm:p-4 lg:p-6">
          <div class="flex items-center gap-1 sm:gap-2">
            <button
              @click="navigateMonth('prev')"
              class="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/30 transition-colors hover:bg-white/20"
              :aria-label="t('calendar.prevMonth')"
            >
              <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 class="ps-display whitespace-nowrap text-2xl !text-white sm:text-3xl">
              {{ monthLabel }}
            </h2>
            <button
              @click="navigateMonth('next')"
              class="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/30 transition-colors hover:bg-white/20"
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
                class="min-h-11 rounded-full px-4 text-sm font-bold transition"
                :class="viewMode === 'list' ? 'bg-lime text-ink' : 'text-white hover:bg-white/10'"
              >
                {{ t('calendar.listView') }}
              </button>
              <button
                @click="viewMode = 'month'"
                class="min-h-11 rounded-full px-4 text-sm font-bold transition"
                :class="viewMode === 'month' ? 'bg-lime text-ink' : 'text-white hover:bg-white/10'"
              >
                {{ t('calendar.monthView') }}
              </button>
            </div>
            <button
              v-if="canAddImport"
              @click="$emit('import-calendar')"
              class="ps-btn ps-btn-ghost hidden md:inline-flex"
            >
              Import
            </button>

            <button
              v-if="canAddExport"
              @click="exportCalendar"
              class="ps-btn ps-btn-ghost hidden md:inline-flex"
              :disabled="exporting"
            >
              <span v-if="exporting">Exporting…</span>
              <span v-else>Export</span>
            </button>

            <button
              v-if="canAddEvent"
              @click="$emit('add-event')"
              class="ps-btn ps-btn-ghost hidden md:inline-flex"
            >
              + New Event
            </button>
          </div>
        </div>

        <!-- ══ Agenda / list view ══════════════════════════════════════ -->
        <div v-if="viewMode === 'list'" class="p-4 sm:p-6">
          <StateBlock v-if="groupedDays.length === 0" class="!border-0 !bg-transparent !shadow-none"
            :title="t('calendar.noEventsMonth')"
            description="Use the arrows above to look at another month." />

          <div v-else class="space-y-6">
            <div v-for="group in groupedDays" :key="group.dateStr">
              <div class="flex items-baseline gap-2 mb-2">
                <h3 class="ps-display text-xl" :class="group.isToday ? '!text-brand' : ''">
                  {{ group.dayLabel }}
                </h3>
                <span v-if="group.isToday" class="rounded-full border-2 border-line bg-lime px-3 py-0.5 text-xs font-bold uppercase tracking-[0.08em] text-ink">
                  {{ t('calendar.today') }}
                </span>
              </div>

              <ul class="space-y-2">
                <li v-for="event in group.events" :key="event.id + '-' + group.dateStr">
                  <button
                    @click="$emit('view-event', event)"
                    class="w-full text-left rounded-xl border border-line/15 hover:border-brand hover:bg-brand-tint/50 p-4 min-h-[48px] transition-colors flex gap-3"
                  >
                    <span class="w-1.5 rounded-full shrink-0" :class="barColor(event)"></span>
                    <span class="flex-1 min-w-0">
                      <span class="block text-base font-medium text-ink">{{ event.title }}</span>
                      <span class="block text-sm text-ink-soft mt-0.5">
                        {{ event.startDate !== event.endDate ? t('calendar.allDay') : event.startTime + (event.endTime ? ' – ' + event.endTime : '') }}
                      </span>
                      <span v-if="event.location" class="block text-sm text-ink-soft mt-0.5 truncate">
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
          <div v-for="day in dayNames" :key="day" class="p-2 text-center font-semibold text-ink-soft text-sm border-b">
            {{ day }}
          </div>

          <div v-for="i in firstDay" :key="'empty-' + i" class="p-2 md:h-[160px] lg:h-[180px] border border-line/10 bg-canvas/50"></div>

          <div
            v-for="day in daysInMonth"
            :key="day"
            class="p-2 border border-line/10 flex flex-col min-h-[120px] md:min-h-[160px] lg:min-h-[180px]"
            :class="isToday(day) ? 'bg-brand-tint ring-2 ring-inset ring-brand' : ''"
          >
            <div class="mb-1">
              <span
                class="inline-flex items-center justify-center text-sm font-semibold rounded-full w-7 h-7"
                :class="isToday(day) ? 'bg-brand text-white' : 'text-ink'"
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
                  class="flex items-center gap-1 text-xs px-1.5 py-1 rounded truncate hover:bg-brand-tint"
                  :class="event.startDate !== event.endDate ? barColorSoft(event) : 'text-ink'"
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
              class="text-xs text-brand-deep font-medium mt-1 text-left hover:underline"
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
            class="bg-white text-black border border-brand rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:bg-coral/10 transition"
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
            class="bg-white text-black border border-brand rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:bg-coral/10 transition"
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
            class="bg-brand text-black rounded-full w-14 h-14 flex items-center justify-center shadow-lg hover:bg-brand transition"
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
import StateBlock from '@/components/StateBlock.vue'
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
  'bg-brand', 'bg-brand', 'bg-lime-deep',
  'bg-sun', 'bg-coral', 'bg-brand',
];
const PALETTE_SOFT = [
  'bg-brand-tint text-brand-deep', 'bg-brand-tint text-brand-deep', 'bg-lime-tint text-teal-deep',
  'bg-sun/30 text-sun-deep', 'bg-coral/15 text-coral-deep', 'bg-brand-tint text-brand-deep',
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