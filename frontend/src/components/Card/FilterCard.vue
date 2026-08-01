<template>
  <section class="rounded-2xl border border-gray-200 bg-white shadow p-4 md:p-6">
    <!-- Search + actions -->
    <div v-if="showSearch" class="relative w-full">
      <div class="flex w-full items-center gap-3">
        <!-- Search -->
        <div class="relative flex-1 align-items-center">
          <input
            v-model="local.query"
            type="text"
            :placeholder="t('filters.searchEvents')"
            class="w-full rounded-lg border px-10 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 hover:border-purple-400 align-items-center transition-shadow duration-200"
          />
          <!-- magnifier -->
          <svg
            class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
            xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                  d="M21 21l-4.35-4.35M10 18a8 8 0 110-16 8 8 0 010 16z"/>
          </svg>
        </div>

        <!-- Desktop-only side actions (new event / customise) -->
        <div class="hidden md:flex md:flex-row gap-2">
          <AddNewEvent v-if="showNewEvent" :onClick="onNewEvent" />
        </div>

        <!-- Mobile floating actions -->
        <div class="flex md:hidden flex-col-reverse gap-2 fixed md:static bottom-4 right-4 z-50">
          <AddNewEvent v-if="showNewEvent" :onClick="onNewEvent" />
        </div>

        <!-- Mobile Filters toggle button -->
        <button
          v-if="showTags || showDates || showFollowed || showStatusDropdown"
          class="sm:hidden shrink-0 rounded-lg border px-3 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-shadow duration-200"
          type="button"
          @click="mobileFiltersOpen = !mobileFiltersOpen"
          :aria-expanded="mobileFiltersOpen ? 'true' : 'false'"
          aria-controls="mobile-filters-panel"
        >
          <span class="inline-flex items-center gap-2">
            {{ t('filters.filters') }}
            <span v-if="activeFilterCount > 0" class="text-xs rounded-full bg-purple-600 text-white px-2 py-0.5">
              {{ activeFilterCount }}
            </span>
            <svg class="h-5 w-5 text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none"
                 viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    :d="mobileFiltersOpen ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'"/>
            </svg>
          </span>
        </button>
      </div>
    </div>

    <!-- ===== Mobile accordion ===== -->
    <div
      v-if="showTags || showDates || showFollowed || showStatusDropdown"
      id="mobile-filters-panel"
      class="sm:hidden mt-3"
      v-show="mobileFiltersOpen"
    >
      <!-- CBD filter -->
      <div v-if="showTags" class="mt-2">
        <p class="text-sm text-gray-700 mb-2">{{ t('filters.filterByInterests') }}</p>

        <!-- mobile dropdown -->
        <div class="relative" ref="mobileDropdownRef">
          <button
            type="button"
            class="w-full rounded-lg border px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-shadow duration-200"
            @click="toggleMobileDropdown"
            @keydown.esc="closeMobileDropdown"
            :aria-expanded="mobileOpen ? 'true' : 'false'"
            aria-haspopup="listbox"
          >
            <span class="truncate">
              {{ selectedSummary }}
            </span>
            <svg class="h-5 w-5 text-gray-500 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                 stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    :d="mobileOpen ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'"/>
            </svg>
          </button>

          <!-- dropdown panel -->
          <div
            v-show="mobileOpen"
            class="absolute z-50 mt-2 w-full rounded-xl border bg-white shadow-lg overflow-hidden"
            role="dialog"
          >
            <div class="max-h-64 overflow-auto p-2">
              <label
                v-for="tag in normalizedTags"
                :key="tag.value"
                class="flex items-center gap-2 px-2 py-2 rounded hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-gray-300"
                  :checked="mobileTempTags.has(tag.value)"
                  @change="toggleTempTag(tag.value)"
                />
                <span class="text-sm text-gray-800">{{ tag.label }}</span>
              </label>
            </div>

            <div class="flex items-center justify-between gap-2 p-2 border-t bg-gray-50">
              <button
                class="text-sm text-gray-700 px-3 py-1 rounded hover:bg-white border"
                @click="clearTempTags"
              >
                {{ t('filters.clear') }}
              </button>
              <div class="flex gap-2">
                <button
                  class="text-sm px-3 py-1 rounded border hover:bg-white"
                  @click="closeMobileDropdown"
                >
                  {{ t('filters.cancel') }}
                </button>
                <button
                  class="text-sm px-3 py-1 rounded bg-purple-600 text-white hover:bg-purple-700"
                  @click="applyTempTags"
                >
                  {{ t('filters.apply') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Mobile: Dates, Followed, Status -->
      <div class="mt-4 grid grid-cols-1 gap-3">
        <div v-if="showDates" class="grid grid-cols-2 gap-3">
          <label class="block">
            <span class="block text-sm text-gray-700 mb-1">{{ t('filters.startDate') }}</span>
            <input
              v-model="local.startDate"
              type="date"
              @click="openDatePicker"
              class="hover:cursor-pointer w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200"
            />
          </label>

          <label class="block">
            <span class="block text-sm text-gray-700 mb-1">{{ t('filters.endDate') }}</span>
            <input
              v-model="local.endDate"
              type="date"
              class="w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200"
            />
          </label>
        </div>

        <label v-if="showFollowed" class="flex items-center gap-2">
          <input v-model="local.followedOnly" type="checkbox" class="h-4 w-4 rounded border-gray-300" />
          <span class="text-gray-800">{{ t('filters.followedOrganisers') }}</span>
        </label>

        <label v-if="showStatusDropdown" class="block">
          <span class="block text-sm text-gray-700 mb-1">{{ t('filters.status') }}</span>
          <select
            v-model="local.status" @change="maybeEmit()"
            class="w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 cursor-pointer transition-shadow duration-200"
          >
            <option value="All">{{ t('filters.statusAll') }}</option>
            <option value="Ongoing">{{ t('filters.statusOngoing') }}</option>
            <option value="Upcoming">{{ t('filters.statusUpcoming') }}</option>
            <option value="Past">{{ t('filters.statusPast') }}</option>
          </select>
        </label>

        <div class="flex items-center justify-between mt-1">
          <button
            type="button"
            class="text-sm text-gray-700 px-3 py-1 rounded hover:bg-gray-100 border"
            @click="resetAll"
            title="Clear all filters"
          >
            {{ t('filters.reset') }}
          </button>
          <button
            type="button"
            class="text-sm px-3 py-1 rounded bg-purple-600 text-white hover:bg-purple-700"
            @click="mobileFiltersOpen = false"
          >
            Done
          </button>
        </div>
      </div>
    </div>

    <!-- ===== Desktop / tablet filters (visible ≥ sm) ===== -->
    <div v-if="showTags" class="mt-4 hidden sm:block">
      <p class="text-sm text-gray-700 mb-2">{{ t('filters.filterByInterests') }}</p>
      <div class="flex flex-wrap gap-2">
        <CBD
          v-for="tag in normalizedTags"
          :key="tag.value"
          :label="tag.label"
          :active="local.tags.has(tag.value)"
          @click="toggleTag(tag.value)"
        />
      </div>
    </div>

    <div class="mt-4 hidden sm:grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] gap-3 items-end">
      <div v-if="showDates" class="grid grid-cols-2 gap-3">
        <label class="block">
          <span class="block text-sm text-gray-700 mb-1">{{ t('filters.startDate') }}</span>
          <input
            v-model="local.startDate"
            type="date"
            @click="($event) => $event.target.showPicker()"
            class="w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200"
          />
        </label>

        <label class="block">
          <span class="block text-sm text-gray-700 mb-1">{{ t('filters.endDate') }}</span>
          <input
            v-model="local.endDate"
            type="date"
            @click="($event) => $event.target.showPicker()"
            class="w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200"
          />
        </label>
      </div>

      <label v-if="showFollowed" class="flex items-center gap-2 sm:col-span-1 lg:col-span-1 mb-2">
        <input v-model="local.followedOnly" type="checkbox" class="h-4 w-4 rounded border-gray-300" />
        <span class="text-gray-800">{{ t('filters.followedOrganisers') }}</span>
      </label>

      <label v-if="showStatusDropdown" class="block">
        <div class="relative">
          <span class="block text-sm text-gray-700 mb-1">{{ t('filters.status') }}</span>
          <select
            v-model="local.status" @change="maybeEmit()"
            class="w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200 appearance-none"
          >
            <option value="All">{{ t('filters.statusAll') }}</option>
            <option value="Ongoing">{{ t('filters.statusOngoing') }}</option>
            <option value="Upcoming">{{ t('filters.statusUpcoming') }}</option>
            <option value="Past">{{ t('filters.statusPast') }}</option>
          </select>
          <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 pt-6">
            <svg class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </div>

        </div>
      </label>
      <div class="flex justify-end sm:col-span-2 lg:col-span-1 lg:col-start-3">
        <button
          type="button"
          class="text-sm text-gray-700 px-3 py-1 rounded hover:bg-gray-100 border"
          @click="resetAll"
          title="Clear all filters"
        >
          {{ t('filters.reset') }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { reactive, watch, onMounted, computed, ref, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
import CBD from '@/components/Button/CBD.vue'
import AddNewEvent from '../Button/AddNewEvent.vue'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({
      query: '',
      startDate: '',
      endDate: '',
      tags: [],
      followedOnly: false,
      status: '',
    }),
  },
  tags: {
    type: Array,
    default: () => [],
  },
  showSearch:   { type: Boolean, default: true },
  showTags:     { type: Boolean, default: true },
  showDates:    { type: Boolean, default: true },
  showFollowed: { type: Boolean, default: true },
  showStatusDropdown: { type: Boolean, default: false },
  showNewEvent: { type: Boolean, default: false },
  showCustomiseForm: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'new-event', 'customise-form'])

/* tags prop accepts either plain strings or { value, label } objects */
const normalizedTags = computed(() =>
  props.tags.map((t) => (typeof t === 'string' ? { value: t, label: t } : t))
)

/* v-model mirror */
const local = reactive({
  query: props.modelValue.query || '',
  startDate: props.modelValue.startDate || '',
  endDate: props.modelValue.endDate || '',
  tags: new Set(props.modelValue.tags || []),
  followedOnly: !!props.modelValue.followedOnly,
  status: props.modelValue.status || 'All',
})

/* ---------- Mobile accordion visibility ---------- */
const mobileFiltersOpen = ref(false)

/* ---------- Mobile CBD dropdown state ---------- */
const mobileOpen = ref(false)
const mobileTempTags = ref(new Set(local.tags))
const mobileDropdownRef = ref(null)

/* Selected summary for collapsed dropdown button */
const selectedSummary = computed(() => {
  const arr = [...local.tags]
  if (arr.length === 0) return 'All'
  if (arr.length === 1) {
    return normalizedTags.value.find((tag) => tag.value === arr[0])?.label ?? arr[0]
  }
  return `${arr.length} selected`
})

/* Active filter count for the mobile button badge */
const activeFilterCount = computed(() => {
  let n = 0
  if (local.tags.size > 0) n++
  if (local.startDate) n++
  if (local.endDate) n++
  if (local.followedOnly) n++
  if (local.status && local.status !== 'All') n++
  return n
})

/* Mobile dropdown handlers */
function toggleMobileDropdown() {
  mobileTempTags.value = new Set(local.tags)
  mobileOpen.value = !mobileOpen.value
}
function closeMobileDropdown() {
  mobileOpen.value = false
}
function toggleTempTag(t) {
  const s = mobileTempTags.value
  s.has(t) ? s.delete(t) : s.add(t)
}
function clearTempTags() {
  mobileTempTags.value = new Set()
}
function applyTempTags() {
  local.tags = new Set(mobileTempTags.value)
  maybeEmit()
  closeMobileDropdown()
}

/* Click-outside to close the dropdown */
function onWindowClick(e) {
  if (!mobileOpen.value) return
  const el = mobileDropdownRef.value
  if (el && !el.contains(e.target)) {
    closeMobileDropdown()
  }
}
onMounted(() => {
  window.addEventListener('click', onWindowClick)
})
onBeforeUnmount(() => {
  window.removeEventListener('click', onWindowClick)
})

/* Desktop chip toggle */
function toggleTag(t) {
  local.tags.has(t) ? local.tags.delete(t) : local.tags.add(t)
  maybeEmit()
}

/* Reset */
function resetAll() {
  local.query = ''
  local.startDate = ''
  local.endDate = ''
  local.tags = new Set()
  local.followedOnly = false
  local.status = 'All'
  maybeEmit()
}

/* Emit helpers */
function snapshot() {
  return {
    query: local.query,
    startDate: local.startDate,
    endDate: local.endDate,
    tags: [...local.tags],
    followedOnly: local.followedOnly,
    status: local.status,
  }
}
function maybeEmit() {
  emit('update:modelValue', snapshot())
}

/* Watch v-model-ish bits */
watch(
  () => [local.query, local.startDate, local.endDate, local.followedOnly, local.status],
  () => maybeEmit(),
  { deep: true }
)

onMounted(() => {
  maybeEmit()
})

/* Buttons */
function onNewEvent() {
  emit('new-event')
}

</script>
<style scoped>
  label {
    cursor: pointer !important;
  }
  label input[type="date"] {
    cursor: pointer !important;
  }
  input[type="date"]::-webkit-calendar-picker-indicator {
    cursor: pointer;
  }
  label select {
    cursor: pointer !important;
  }
</style>
