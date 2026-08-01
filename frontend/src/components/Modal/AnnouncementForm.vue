<template>
    <div class="fixed inset-0 z-[100] flex items-center justify-center" @click="!submitting && emit('close')">


    <!-- PANEL -->
    <div
        class="relative mx-auto w-[min(96vw,1280px)] rounded-xl bg-white shadow-xl
                dark:bg-gray-900 dark:text-gray-100 overflow-hidden max-h-[92vh] overflow-y-auto p-2"
        role="dialog" aria-modal="true"
        @click.stop
    >
    <!-- close -->
    <button
    class="absolute right-3 top-3 z-10 text-2xl leading-none opacity-70 hover:opacity-100"
    @click="!submitting && emit('close')"
    :disabled="submitting"
    aria-label="Close"
    >×</button>

    <div class="grid md:grid-cols-[1fr_1.2fr] md:h-[680px]">

        <div class="order-1 md:order-2 flex flex-col">
            <!-- profile -->
            <div class="px-6 pt-6">
                <div class="flex items-center gap-3">
                <img :src="displayAvatar" alt="" class="h-10 w-10 rounded-full object-cover" />
                <div class="font-medium">{{ name }}</div>
                </div>
            </div>

            <!-- Event select -->
            <div class="px-6 mt-2">
                <label class="sr-only">Select event</label>
                <div class="relative">
                    <select
                        v-model="selectedEventTitle"
                        class="w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-1 focus:ring-purple-400 border-gray-300
                        hover:border-purple-400 focus:border-purple-400 cursor-pointer transition-shadow duration-200 appearance-none"
                        aria-label="Select event"
                    >
                        <option disabled value="">Select event</option>
                        <option
                        v-for="(e, i) in eventsNormalized"
                        :key="i"
                        :value="e.title"
                        >
                            {{ e.title }}
                        </option>
                    </select>
                    <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 pt-1">
                        <svg class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                        </svg>
                    </div>
                </div>

                <div v-if="selectedEventObj" class="text-[11px] text-gray-500 mt-1">
                Organiser:
                <span class="font-medium text-gray-700 dark:text-gray-300">
                    {{ selectedEventObj.organizer || '—' }}
                </span>
                </div>
            </div>

        <div class="mt-4 block md:hidden relative h-56 rounded-md overflow-hidden bg-gray-100 dark:bg-gray-800 m-6">
            <img
                v-if="selectedEventTitle"
                :src="displayImage"
                alt="Event image"
                class="absolute inset-0 h-full w-full object-cover"
            />
            <div v-else class="absolute inset-0 grid place-items-center text-center">
                <div class="space-y-1 text-gray-600 dark:text-gray-300">
                    <p class="text-sm font-medium">Select an event to preview its image</p>
                    <p class="text-xs">Image will appear once you choose an event</p>
                </div>
            </div>
        </div>

        <!-- title -->
        <div class="px-6 mt-5">
        <input
            v-model="title"
            type="text"
            placeholder="Title"
            class="text-base border rounded-md py-2 px-3 w-full focus:outline-none focus:ring-1 transition-shadow duration-200 mb-1
                   border-gray-300 hover:border-purple-400 focus:border-purple-400 focus:ring-purple-400"
        />
        </div>

        <!-- body -->
        <div class="px-6 mt-2 flex-1">
        <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-xs text-gray-500">Announcement</span>
            <div class="flex items-center gap-2 text-sm shrink-0">
                <button
                    type="button"
                    :disabled="!body.trim() || rewriting"
                    @click="rewriteWithAI"
                    class="font-medium text-purple-600 hover:text-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    {{ rewriting ? 'Rewriting…' : '✨ Rewrite with AI' }}
                </button>
                <button v-if="rewriteStash !== null" type="button" @click="undoRewrite" class="text-gray-500 hover:text-gray-700 underline">
                    Undo
                </button>
            </div>
        </div>
        <textarea
            v-model="body"
            rows="10"
            placeholder="Write your announcement here..."
            class="w-full h-full min-h-[220px] rounded-md border p-3 resize-none focus:outline-none focus:ring-1 transition-shadow duration-200
                   border-gray-300 hover:border-purple-400 focus:border-purple-400 focus:ring-purple-400"
        />
        <p v-if="rewriteError" class="text-red-500 text-sm mt-1">{{ rewriteError }}</p>

        <button
            type="button"
            :disabled="!body.trim() || autofilling"
            @click="autofillWithAI"
            class="mt-2 text-sm font-medium text-purple-600 hover:text-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
        >
            {{ autofilling ? 'Filling in…' : '🪄 Fill in details with AI' }}
        </button>
        <p class="text-xs text-gray-400 mt-0.5">Suggests title, audience and type from what you've written — only fills fields that are still empty.</p>
        <p v-if="autofillError" class="text-red-500 text-sm mt-1">{{ autofillError }}</p>
        </div>

        <!-- ===== FOOTER ===== -->
        <div class="px-6 py-4 mt-4">

        <!-- Who this will actually reach. Shown before sending, because
             operators previously had no idea. -->
        <div v-if="audience" class="mb-3 flex items-center gap-2 text-sm">
            <svg class="h-4 w-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
            </svg>
            <span v-if="reachLoading" class="text-gray-400">Checking who this reaches…</span>
            <span v-else-if="reachNeedsEvent" class="text-amber-700">
                Choose an event to see who this reaches.
            </span>
            <span v-else-if="reach" class="text-gray-600">
                This will reach <strong class="text-gray-900">{{ reach.total }}</strong>
                {{ reach.total === 1 ? 'person' : 'people' }}<template v-if="reach.beneficiaries && reach.volunteers">
                ({{ reach.beneficiaries }} beneficiaries, {{ reach.volunteers }} volunteers)</template>.
            </span>
        </div>

        <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-end">
            <div class="flex flex-col gap-3 md:flex-row md:items-stretch md:w-full lg:w-auto">
            <div class="relative inline-block text-left w-full md:flex-1 lg:w-auto" @keydown="onAudienceKeydown">
                <button
                ref="audienceBtnRef"
                type="button"
                class="w-full rounded-md border px-3 py-2 text-sm bg-white text-gray-900 border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 flex items-center justify-between gap-2
                hover:border-purple-400 focus:border-purple-400
                focus:outline-none focus:ring-1 focus:ring-purple-400 cursor-pointer transition-shadow duration-200 min-w-[140px]
                "
                @click="toggleAudience"
                aria-haspopup="listbox"
                :aria-expanded="audienceOpen"
                aria-label="Select audience"
                >
                <span class="truncate" :class="audience ? '' : 'text-black'">{{ selectedAudienceLabel || 'Select Audience' }}</span>
                <svg class="h-4 w-4 opacity-70" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M5.23 7.27a.75.75 0 011.06-.02L10 10.48l3.71-3.23a.75.75 0 111.04 1.08l-4.25 3.7a.75.75 0 01-1.02 0l-4.25-3.7a.75.75 0 01-.02-1.06z"/>
                </svg>
                </button>

                <ul
                v-if="audienceOpen"
                ref="audienceListRef"
                class="absolute bottom-full mb-1 z-50 w-full rounded-md border bg-white dark:bg-gray-800 dark:border-gray-700 shadow-lg overflow-hidden"
                role="listbox"
                >
                <li
                    v-for="(opt, i) in audienceOptions"
                    :key="opt.value"
                    :class="[
                    'px-3 py-2 text-sm cursor-pointer flex items-center justify-between',
                    i === audienceActiveIndex ? 'bg-gray-100 dark:bg-gray-700' : '',
                    audience === opt.value ? 'font-semibold' : ''
                    ]"
                    role="option"
                    :aria-selected="audience === opt.value"
                    @mouseenter="audienceActiveIndex = i"
                    @mouseleave="audienceActiveIndex = -1"
                    @click="selectAudience(opt)"
                >
                    <span>{{ opt.label }}</span>
                    <svg v-if="audience === opt.value" class="h-4 w-4 opacity-70" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M16.704 5.29a1 1 0 010 1.414l-7.25 7.25a1 1 0 01-1.414 0l-3-3a1 1 0 111.414-1.414l2.293 2.293 6.543-6.543a1 1 0 011.414 0z" clip-rule="evenodd"/>
                    </svg>
                </li>
                </ul>
            </div>
            <!-- Status -->
            <div class="relative inline-block text-left w-full md:flex-1 lg:w-auto" @keydown="onStatusKeydown">
                <button
                ref="statusBtnRef"
                type="button"
                class="hover:border-purple-400 focus:border-purple-400 border-gray-300
                        focus:outline-none focus:ring-1 focus:ring-purple-400 transition-shadow duration-200 min-w-[140px]"
                :class="statusBtnClasses + ' w-full'"
                @click="toggleStatus"
                aria-haspopup="listbox"
                :aria-expanded="statusOpen"
                aria-label="Select status"
                >
                <span class="truncate" :class="status ? '' : 'text-black'">{{ status ? statusLabels[status] : 'Select status' }}</span>
                <svg class="h-4 w-4 opacity-70" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M5.23 7.27a.75.75 0 011.06-.02L10 10.48l3.71-3.23a.75.75 0 111.04 1.08l-4.25 3.7a.75.75 0 01-1.02 0l-4.25-3.7a.75.75 0 01-.02-1.06z"/>
                </svg>
                </button>

                <ul
                v-if="statusOpen"
                ref="statusListRef"
                class="absolute bottom-full mb-1 z-50 w-full rounded-md border bg-white dark:bg-gray-800 dark:border-gray-700 shadow-lg overflow-hidden"
                role="listbox"
                >
                <li
                    v-for="(opt, i) in statusOptions"
                    :key="opt"
                    :class="[
                    'px-3 py-2 text-sm cursor-pointer flex items-center justify-between',
                    i === statusActiveIndex ? 'bg-gray-100 dark:bg-gray-700' : '',
                    status === opt ? 'font-semibold' : ''
                    ]"
                    role="option"
                    :aria-selected="status === opt"
                    @mouseenter="statusActiveIndex = i"
                    @mouseleave="statusActiveIndex = -1"
                    @click="selectStatus(opt)"
                >
                    <span class="flex items-center gap-2">
                    <span
                        class="inline-block h-3 w-3 rounded-full"
                        :class="{
                        'bg-red-600': opt === 'cancelled',
                        'bg-amber-600': opt === 'rescheduled',
                        'bg-purple-600': opt === 'update',
                        'bg-green-600': opt === 'new_event'
                        }"
                    />
                    {{ statusLabels[opt] || opt }}
                    </span>
                    <svg v-if="status === opt" class="h-4 w-4 opacity-70" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M16.704 5.29a1 1 0 010 1.414l-7.25 7.25a1 1 0 01-1.414 0l-3-3a1 1 0 111.414-1.414l2.293 2.293 6.543-6.543a1 1 0 011.414 0z" clip-rule="evenodd"/>
                    </svg>
                </li>
                </ul>
            </div>
            </div>

            <button
            type="submit"
            :disabled="!canPost"
            class="w-full md:w-full lg:w-auto px-4 py-2 rounded-md bg-purple-600 text-white hover:bg-purple-700
                    disabled:opacity-30 disabled:cursor-not-allowed"
            @click="submit"
            >
            {{ submitting ? (props.existingData ? 'Saving…' : 'Posting…') : (props.existingData ? 'Update' : 'Post') }}
            </button>
        </div>
        </div>
    </div>

    <!-- IMAGE PANEL (hidden on <md) -->
    <div class="order-2 md:order-1 relative bg-gray-100 dark:bg-gray-800 md:h-full h-64 hidden md:block">
        <img
        v-if="selectedEventTitle"
        :src="displayImage"
        alt="Event image"
        class="absolute inset-0 h-full w-full object-cover"
        />
        <div v-else class="absolute inset-0 grid place-items-center text-center p-6">
        <div class="space-y-1 text-gray-600 dark:text-gray-300">
            <p class="text-sm font-medium">Select an event to preview its image</p>
            <p class="text-xs">Image will appear once you choose an event</p>
        </div>
        </div>
    </div>
    </div>
</div>
</div>

</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, reactive } from 'vue';
import { apiClient } from '@/utils/api';
import { useToast } from '@/composables/useToast';

const props = defineProps({
    name: { type: String, default: 'Username' },
    clubAvatar: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    closeOnEsc: { type: Boolean, default: true },
    existingData: { type: Object, default: null }
});

const emit = defineEmits(['close', 'created']);
const { showSuccess, showError } = useToast();

const title = ref('');
const body = ref('');
const selectedEventTitle = ref('');
const status = ref('');
const audience = ref('');
const events = ref([]);
const loading = ref(false);
const submitting = ref(false);
const errorMsg = ref(null);

const rewriting = ref(false);
const rewriteError = ref('');
const rewriteStash = ref(null);
const autofilling = ref(false);
const autofillError = ref('');

const eventsNormalized = computed(() => events.value);

const selectedEventObj = computed(() =>
    eventsNormalized.value.find(e => e.title === selectedEventTitle.value)
);

const displayImage = computed(() =>
    selectedEventObj.value?.image || '/assets/poster_placeholder.jpg'
);

const fallbackAvatar = new URL('../../assets/profile_picture.png', import.meta.url).href;

const displayAvatar = computed(() => 
  props.clubAvatar || fallbackAvatar
)

const canPost = computed(() =>
    title.value.trim() &&
    body.value.trim() &&
    selectedEventTitle.value !== '' &&
    selectedEventObj.value !== undefined &&
    status.value !== '' &&
    audience.value !== '' &&
    !submitting.value
);

const audienceOpen = ref(false);
const audienceBtnRef = ref(null);
const audienceListRef = ref(null);
// Audience vocabulary shared with the backend (helpers/announcementAudiences.js).
// 'Following' is gone: the follow feature was removed from the product, so
// it could only ever have reached the same people as all_beneficiaries.
// Volunteer audiences are new — volunteers previously had no announcements.
const audienceOptions = [
    { value: 'all_beneficiaries', label: 'All beneficiaries' },
    { value: 'event_participants', label: 'Registered for this event' },
    { value: 'all_volunteers',    label: 'All volunteers' },
    { value: 'event_volunteers',  label: 'Volunteers on this event' },
    { value: 'everyone',          label: 'Everyone' },
];
// Audiences that only mean something with an event attached.
const EVENT_SCOPED = ['event_participants', 'event_volunteers'];
const audienceActiveIndex = ref(-1);

// Rows created before the vocabulary change still hold the old values.
// Mirrors LEGACY_MAP in backend/helpers/announcementAudiences.js — kept in
// sync by hand because the frontend can't import from the backend package.
const LEGACY_AUDIENCE_MAP = {
    all: 'all_beneficiaries',
    following: 'all_beneficiaries',
    participants: 'event_participants',
};

// Maps whatever is stored onto an option this form can actually display.
// Returns '' for an unknown value so the picker shows "Select Audience"
// and canPost blocks submission, rather than posting something meaningless.
function normaliseAudienceValue(value) {
    const key = String(value ?? '').trim().toLowerCase();
    if (!key) return '';
    if (audienceOptions.some(o => o.value === key)) return key;
    return LEGACY_AUDIENCE_MAP[key] ?? '';
}

const selectedAudienceLabel = computed(
    () => audienceOptions.find(o => o.value === audience.value)?.label ?? ''
);

// ── Live recipient count ─────────────────────────────────────────────────
// Operators had no way to tell who a message would actually reach before
// sending it. This resolves the audience (plus event, for event-scoped
// audiences) into a headcount.
const reach = ref(null);
const reachLoading = ref(false);

const reachEventId = computed(() => {
    const ev = eventsNormalized.value.find(e => e.title === selectedEventTitle.value);
    return ev?.id ?? null;
});

async function loadReach() {
    if (!audience.value) { reach.value = null; return; }
    // Event-scoped audiences can't be counted until an event is chosen.
    if (EVENT_SCOPED.includes(audience.value) && !reachEventId.value) {
        reach.value = null;
        return;
    }
    reachLoading.value = true;
    try {
        const params = new URLSearchParams({ audience: audience.value });
        if (reachEventId.value) params.set('event_id', String(reachEventId.value));
        reach.value = await apiClient.get(`/operator/announcements/reach?${params}`);
    } catch (e) {
        // Advisory only — never block sending because the count failed.
        console.warn('Failed to load recipient count:', e);
        reach.value = null;
    } finally {
        reachLoading.value = false;
    }
}

// An event-scoped audience with no event chosen yet: tell the operator why
// there's no count rather than showing nothing.
const reachNeedsEvent = computed(
    () => EVENT_SCOPED.includes(audience.value) && !reachEventId.value
);

watch([audience, reachEventId], loadReach, { immediate: true });

const statusOptions = ['cancelled', 'rescheduled', 'update', 'new_event']
const statusOpen = ref(false)
const statusBtnRef = ref(null)
const statusListRef = ref(null)
const statusActiveIndex = ref(-1)

const statusColorMap = {
    cancelled:   'bg-red-600 text-white border-red-600',
    rescheduled: 'bg-amber-600 text-white border-amber-600',
    update:      'bg-purple-500 text-white border-purple-400',
    new_event: 'bg-green-600 text-white border-green-600',
}
const statusBtnClasses = computed(() => {
    const base = 'rounded-md border px-3 py-2 text-sm transition-colors flex items-center justify-between gap-2'
    const neutral = 'bg-white text-gray-900 border-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700'
    return `${base} ${status.value ? statusColorMap[status.value] : neutral}`
})

//mapping for status labels
const statusLabels = {
    cancelled: 'Cancelled',
    rescheduled: 'Rescheduled', 
    update: 'Update',
    new_event: 'New Event',
}

// call API get events by club
async function getEvents() {
    try {
    loading.value = true;

    // Fetch both events and club profile in parallel
    const [eventsResponse, clubProfileResponse] = await Promise.all([
      apiClient.get('/operator/events/byOperator/filtered?status=Upcoming&page=1&numPerPage=1000'),
      apiClient.get('/operator/profile')
    ]);

    // Handle different response structures
    const data = eventsResponse?.data ?? eventsResponse ?? [];
    const eventsList = Array.isArray(data) ? data : [];

    // Get club name from profile
    const clubProfile = Array.isArray(clubProfileResponse) ? clubProfileResponse[0] : clubProfileResponse;
    const clubName = clubProfile?.name || '';

    events.value = eventsList.map(event => ({
      id: event.event_id || event.id,
      title: event.title,
      image: event.poster || '',
      organizer: clubName
    }));
  } catch (error) {
    console.error('Error fetching events:', error);
    events.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
    await getEvents();

    // Prefill form if editing existing announcement
    if (props.existingData) {
        title.value = props.existingData.title || '';
        body.value = props.existingData.description || '';

        const normalizeStatusType = (t) => {
            if (!t) return '';
            return String(t).trim().toLowerCase().replace(/\s+/g, '_');
        };
        status.value = normalizeStatusType(props.existingData.type) || '';

        // Match the stored value to an option by its own vocabulary. This
        // used to capitalise the first letter for display, which was correct
        // back when audiences were 'All'/'Following'. With the snake_case
        // vocabulary it produced 'All_beneficiaries', matching no option, so
        // opening an announcement to edit it showed an empty audience picker
        // and quietly dropped the operator's original choice.
        audience.value = normaliseAudienceValue(props.existingData.audience);

        // Find and select the event by ID
        const eventToSelect = events.value.find(e => e.id === props.existingData.event_id);
        if (eventToSelect) {
            selectedEventTitle.value = eventToSelect.title;
        }
    }
})

async function rewriteWithAI() {
    if (!body.value.trim()) return;
    rewriteError.value = '';
    rewriting.value = true;
    try {
        const json = await apiClient.post('/operator/announcements/rewrite-description', {
            title: title.value,
            body: body.value,
            eventTitle: selectedEventTitle.value,
        });
        rewriteStash.value = body.value;
        body.value = json.description;
    } catch {
        rewriteError.value = "Couldn't rewrite, try again";
    } finally {
        rewriting.value = false;
    }
}

function undoRewrite() {
    if (rewriteStash.value === null) return;
    body.value = rewriteStash.value;
    rewriteStash.value = null;
}

async function autofillWithAI() {
    if (!body.value.trim()) return;
    autofillError.value = '';
    autofilling.value = true;
    try {
        const json = await apiClient.post('/operator/announcements/autofill-details', {
            body: body.value,
            eventSelected: !!selectedEventObj.value,
        });
        if (!title.value.trim() && json.title) title.value = json.title;
        if (!audience.value && json.audience) audience.value = json.audience;
        if (!status.value && json.type) status.value = json.type;
    } catch {
        autofillError.value = "Couldn't fill in details, try again";
    } finally {
        autofilling.value = false;
    }
}

async function submit() {
    if (!canPost.value) return;
    submitting.value = true;
    errorMsg.value = null;
    try {
        const selectedEvent = eventsNormalized.value.find(e => e.title === selectedEventTitle.value);

        const payload = {
            title: title.value.trim(),
            description: body.value.trim(),
            event_id: selectedEvent?.id || '',
            type: status.value,
            audience: audience.value
        };

        // If editing existing announcement, use PATCH, otherwise POST
        if (props.existingData?.id) {
            payload.announcementID = props.existingData.id;
            await apiClient.patch('/operator/announcements/edit', payload);
            showSuccess('Announcement updated successfully!');
        } else {
            await apiClient.post('/operator/announcements/post', payload);
            showSuccess('Announcement posted successfully!');
        }
        setTimeout(() => {
            emit('created', payload);
            emit('close');
            submitting.value = false;
        }, 2000);

        // emit('created', payload);
        // emit('close');
    } catch (error) {
        console.error('Error submitting announcement:', error);
        const msg = props.existingData
            ? 'Failed to update announcement'
            : 'Failed to create announcement';
        showError(msg);
        submitting.value = false;
    } 
}

function openAudience() { audienceOpen.value = true; }
function closeAudience() { audienceOpen.value = false; audienceActiveIndex.value = -1; }
function toggleAudience() { audienceOpen.value ? closeAudience() : openAudience(); }
function selectAudience(opt) { audience.value = opt.value; closeAudience(); }
function onAudienceKeydown(e) {
    if (!audienceOpen.value && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); openAudience(); audienceActiveIndex.value = 0; return;
    }
    if (!audienceOpen.value) return;
    if (e.key === 'Escape') { e.preventDefault(); closeAudience(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); audienceActiveIndex.value = (audienceActiveIndex.value + 1) % audienceOptions.length; }
    if (e.key === 'ArrowUp')   { e.preventDefault(); audienceActiveIndex.value = (audienceActiveIndex.value - 1 + audienceOptions.length) % audienceOptions.length; }
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const opt = audienceOptions[audienceActiveIndex.value];
        if (opt) selectAudience(opt);
    }
}

// Status drop-up
function openStatus() { statusOpen.value = true; }
function closeStatus() { statusOpen.value = false; statusActiveIndex.value = -1; }
function toggleStatus() { statusOpen.value ? closeStatus() : openStatus(); }
function selectStatus(opt) { status.value = opt; closeStatus(); }
function onStatusKeydown(e) {
    if (!statusOpen.value && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); openStatus(); statusActiveIndex.value = 0; return;
    }
    if (!statusOpen.value) return;
    if (e.key === 'Escape') { e.preventDefault(); closeStatus(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); statusActiveIndex.value = (statusActiveIndex.value + 1) % statusOptions.length; }
    if (e.key === 'ArrowUp')   { e.preventDefault(); statusActiveIndex.value = (statusActiveIndex.value - 1 + statusOptions.length) % statusOptions.length; }
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const opt = statusOptions[statusActiveIndex.value];
        if (opt) selectStatus(opt);
    }
}

const allowEsc = computed(() => props.closeOnEsc && !submitting.value);

function onClickOutside(e) {
    const els = [audienceBtnRef.value, audienceListRef.value, statusBtnRef.value, statusListRef.value].filter(Boolean);
    const inside = els.some(el => el.contains(e.target));
    if (!inside) { closeAudience(); closeStatus(); }
}
onMounted(() => document.addEventListener('mousedown', onClickOutside));
onBeforeUnmount(() => document.removeEventListener('mousedown', onClickOutside));

function trapEsc(e) {  if (e.key !== 'Escape') return;
    if (!allowEsc.value) return;

    const active = document.activeElement;
    if (active && active.getAttribute && active.getAttribute('data-ignore-esc') !== null) return;

    emit('close');
}
onMounted(() => document.addEventListener('keydown', trapEsc));
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc));

watch(audience, val => { audienceActiveIndex.value = audienceOptions.findIndex(o => o.value === val); })
watch(status,   val => { statusActiveIndex.value   = statusOptions.findIndex(o => o === val); })
</script>