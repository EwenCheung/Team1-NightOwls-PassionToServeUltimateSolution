<template>
  <section class="ps-panel p-4 md:p-6">
    <!-- Search + actions -->
    <div v-if="showSearch" class="relative w-full">
      <div class="flex w-full items-center gap-3">
        <!-- Search -->
        <div class="relative flex-1 align-items-center">
          <input
            ref="searchInput"
            v-model="local.query"
            type="text"
            :placeholder="t('filters.searchEvents')"
            class="ps-input !min-h-12 pl-11 pr-16"
          />
          <!-- magnifier -->
          <svg
            class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-teal-deep"
            xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M21 21l-4.35-4.35M10 18a8 8 0 110-16 8 8 0 010 16z"/>
          </svg>
          <!-- Shortcut hint. Hidden on touch-sized screens where there is no
               keyboard to press it with, and aria-hidden because the same
               affordance is not reachable by assistive tech users anyway. -->
          <kbd
            class="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border-2
                   border-line/15 bg-canvas-deep px-2 py-0.5 font-sans text-[0.6875rem] font-bold text-ink-soft sm:block"
            aria-hidden="true"
          >/</kbd>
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
          class="ps-btn ps-btn-ghost sm:hidden shrink-0"
          type="button"
          @click="mobileFiltersOpen = !mobileFiltersOpen"
          :aria-expanded="mobileFiltersOpen ? 'true' : 'false'"
          aria-controls="mobile-filters-panel"
        >
          <span class="inline-flex items-center gap-2">
            {{ t('filters.filters') }}
            <span v-if="activeFilterCount > 0" class="rounded-full border-2 border-line bg-lime px-2 py-0.5 text-xs font-bold text-ink">
              {{ activeFilterCount }}
            </span>
            <svg class="h-5 w-5 text-ink-soft" xmlns="http://www.w3.org/2000/svg" fill="none"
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
        <p class="ps-label mb-2.5">{{ t('filters.filterByInterests') }}</p>

        <!-- mobile dropdown -->
        <div class="relative" ref="mobileDropdownRef">
          <button
            type="button"
            class="ps-input flex items-center justify-between gap-2 text-left"
            @click="toggleMobileDropdown"
            @keydown.esc="closeMobileDropdown"
            :aria-expanded="mobileOpen ? 'true' : 'false'"
            aria-haspopup="listbox"
          >
            <span class="truncate">
              {{ selectedSummary }}
            </span>
            <svg class="h-5 w-5 shrink-0 text-ink-soft" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                 stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    :d="mobileOpen ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'"/>
            </svg>
          </button>

          <!-- dropdown panel -->
          <div
            v-show="mobileOpen"
            class="ps-card absolute z-50 mt-2 w-full overflow-hidden !rounded-2xl"
            role="dialog"
          >
            <div class="max-h-64 overflow-auto p-2">
              <label
                v-for="tag in normalizedTags"
                :key="tag.value"
                class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 hover:bg-brand-tint"
              >
                <input
                  type="checkbox"
                  class="h-5 w-5 rounded-md border-2 border-line/25 accent-[var(--color-brand)]"
                  :checked="mobileTempTags.has(tag.value)"
                  @change="toggleTempTag(tag.value)"
                />
                <span class="text-sm font-semibold text-ink">{{ tag.label }}</span>
              </label>
            </div>

            <div class="flex items-center justify-between gap-2 border-t-2 border-line/10 bg-canvas p-2.5">
              <button
                class="ps-btn ps-btn-ghost"
                @click="clearTempTags"
              >
                {{ t('filters.clear') }}
              </button>
              <div class="flex gap-2">
                <button
                  class="ps-btn ps-btn-ghost"
                  @click="closeMobileDropdown"
                >
                  {{ t('filters.cancel') }}
                </button>
                <button
                  class="ps-btn ps-btn-primary"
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
            <span class="ps-label">{{ t('filters.startDate') }}</span>
            <input
              v-model="local.startDate"
              type="date"
              @click="openDatePicker"
              class="ps-input cursor-pointer"
            />
          </label>

          <label class="block">
            <span class="ps-label">{{ t('filters.endDate') }}</span>
            <input
              v-model="local.endDate"
              type="date"
              class="ps-input cursor-pointer"
            />
          </label>
        </div>

        <label v-if="showFollowed" class="flex items-center gap-2">
          <input v-model="local.followedOnly" type="checkbox" class="h-5 w-5 rounded-md border-2 border-line/25 accent-[var(--color-brand)]" />
          <span class="font-semibold text-ink">{{ t('filters.followedOrganisers') }}</span>
        </label>

        <label v-if="showStatusDropdown" class="block">
          <span class="ps-label">{{ t('filters.status') }}</span>
          <select
            v-model="local.status" @change="maybeEmit()"
            class="ps-input cursor-pointer"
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
            class="ps-btn ps-btn-ghost"
            @click="resetAll"
            title="Clear all filters"
          >
            {{ t('filters.reset') }}
          </button>
          <button
            type="button"
            class="ps-btn ps-btn-primary"
            @click="mobileFiltersOpen = false"
          >
            Done
          </button>
        </div>
      </div>
    </div>

    <!-- ===== Desktop / tablet filters (visible ≥ sm) ===== -->
    <div v-if="showTags" class="mt-4 hidden sm:block">
      <p class="ps-label mb-2.5">{{ t('filters.filterByInterests') }}</p>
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
          <span class="ps-label">{{ t('filters.startDate') }}</span>
          <input
            v-model="local.startDate"
            type="date"
            @click="($event) => $event.target.showPicker()"
            class="ps-input cursor-pointer"
          />
        </label>

        <label class="block">
          <span class="ps-label">{{ t('filters.endDate') }}</span>
          <input
            v-model="local.endDate"
            type="date"
            @click="($event) => $event.target.showPicker()"
            class="ps-input cursor-pointer"
          />
        </label>
      </div>

      <label v-if="showFollowed" class="flex items-center gap-2 sm:col-span-1 lg:col-span-1 mb-2">
        <input v-model="local.followedOnly" type="checkbox" class="h-5 w-5 rounded-md border-2 border-line/25 accent-[var(--color-brand)]" />
        <span class="font-semibold text-ink">{{ t('filters.followedOrganisers') }}</span>
      </label>

      <label v-if="showStatusDropdown" class="block">
        <div class="relative">
          <span class="ps-label">{{ t('filters.status') }}</span>
          <select
            v-model="local.status" @change="maybeEmit()"
            class="ps-input cursor-pointer appearance-none pr-10"
          >
            <option value="All">{{ t('filters.statusAll') }}</option>
            <option value="Ongoing">{{ t('filters.statusOngoing') }}</option>
            <option value="Upcoming">{{ t('filters.statusUpcoming') }}</option>
            <option value="Past">{{ t('filters.statusPast') }}</option>
          </select>
          <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 pt-6">
            <svg class="h-5 w-5 text-ink-soft" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </div>

        </div>
      </label>
      <div class="flex justify-end sm:col-span-2 lg:col-span-1 lg:col-start-3">
        <button
          type="button"
          class="ps-btn ps-btn-ghost"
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
/* "/" jumps to search, Escape leaves it. Guarded so it never steals the key
   while the user is typing into some other field on the page. */
const searchInput = ref(null)
function onSearchShortcut(e) {
  const tag = e.target?.tagName
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable
  if (e.key === '/' && !typing) {
    e.preventDefault()
    searchInput.value?.focus()
  } else if (e.key === 'Escape' && e.target === searchInput.value) {
    searchInput.value.blur()
  }
}

onMounted(() => {
  window.addEventListener('click', onWindowClick)
  window.addEventListener('keydown', onSearchShortcut)
})
onBeforeUnmount(() => {
  window.removeEventListener('click', onWindowClick)
  window.removeEventListener('keydown', onSearchShortcut)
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

/* ...and the other direction: the parent can reset the filters itself (the
   "Clear filters" button on the empty state). Without this the inputs keep
   showing a query that is no longer being applied. */
function matchesLocal(v) {
  return (v.query || '') === local.query
    && (v.startDate || '') === local.startDate
    && (v.endDate || '') === local.endDate
    && !!v.followedOnly === local.followedOnly
    && (v.status || 'All') === local.status
    && [...(v.tags || [])].join() === [...local.tags].join()
}
watch(
  () => props.modelValue,
  (v) => {
    if (!v || matchesLocal(v)) return
    local.query = v.query || ''
    local.startDate = v.startDate || ''
    local.endDate = v.endDate || ''
    local.tags = new Set(v.tags || [])
    local.followedOnly = !!v.followedOnly
    local.status = v.status || 'All'
    mobileTempTags.value = new Set(local.tags)
  },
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
