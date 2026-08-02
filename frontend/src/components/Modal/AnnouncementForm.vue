<template>
    <div class="fixed inset-0 z-[100] flex items-center justify-center" @click="!submitting && emit('close')">


    <!-- PANEL -->
    <div
        class="ps-card relative mx-auto w-[min(96vw,1280px)] max-h-[92vh] overflow-y-auto overflow-hidden !rounded-[1.75rem] p-2"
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

        <div class="order-1 md:order-2 flex flex-col overflow-y-auto">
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
                        class="ps-input
                        hover:border-brand focus:border-brand cursor-pointer transition-shadow duration-200 appearance-none"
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
                        <svg class="h-5 w-5 text-ink-soft" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                        </svg>
                    </div>
                </div>

                <div v-if="selectedEventObj" class="text-[11px] text-ink-soft mt-1">
                Organiser:
                <span class="font-medium text-ink-soft">
                    {{ selectedEventObj.organizer || '—' }}
                </span>
                </div>
            </div>

        <div class="mt-4 block md:hidden relative h-56 rounded-md overflow-hidden bg-canvas-deep m-6">
            <img
                v-if="selectedEventTitle"
                :src="displayImage"
                alt="Event image"
                class="absolute inset-0 h-full w-full object-cover"
            />
            <div v-else class="absolute inset-0 grid place-items-center text-center">
                <div class="space-y-1 text-ink-soft">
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
            class="ps-input !min-h-12 mb-1 text-base"
        />
        </div>

        <!-- body -->
        <div class="px-6 mt-2">
        <div class="flex items-center justify-between gap-2 mb-1">
            <span class="ps-label !mb-0">Announcement</span>
            <div class="flex items-center gap-2 text-sm shrink-0">
                <button
                    type="button"
                    :disabled="!body.trim() || rewriting"
                    @click="rewriteWithAI"
                    class="ps-btn ps-btn-lime !min-h-9 !px-3 !text-xs disabled:!bg-canvas-deep"
                >
                    {{ rewriting ? 'Rewriting…' : '✨ Rewrite with AI' }}
                </button>
                <button v-if="rewriteStash !== null" type="button" @click="undoRewrite" class="ps-btn ps-btn-ghost !min-h-9 !px-3 !text-xs">
                    Undo
                </button>
            </div>
        </div>
        <textarea
            v-model="body"
            rows="10"
            placeholder="Write your announcement here..."
            class="ps-input min-h-[220px] w-full resize-none p-3"
        />
        <p v-if="rewriteError" class="mt-1 text-sm font-semibold text-coral-deep">{{ rewriteError }}</p>

        <button
            type="button"
            :disabled="!body.trim() || autofilling"
            @click="autofillWithAI"
            class="ps-btn ps-btn-lime mt-3 !min-h-10 !text-xs disabled:!bg-canvas-deep"
        >
            {{ autofilling ? 'Filling in…' : '🪄 Fill in details with AI' }}
        </button>
        <p class="mt-1.5 text-xs text-ink-soft">Suggests title, audience and type from what you've written — only fills fields that are still empty.</p>
        <p v-if="autofillError" class="mt-1 text-sm font-semibold text-coral-deep">{{ autofillError }}</p>
        </div>

        <!-- ===== FOOTER ===== -->
        <div class="px-6 py-2 mt-2">

        <!-- Who this will actually reach. Shown before sending, because
             operators previously had no idea. -->
        <div v-if="audience" class="mb-4 flex items-center gap-2.5 rounded-2xl border-2 border-line/10 bg-canvas-deep/50 px-3.5 py-2.5 text-sm">
            <svg class="h-4 w-4 shrink-0 text-teal-deep" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
            </svg>
            <span v-if="reachLoading" class="text-ink-soft">Checking who this reaches…</span>
            <span v-else-if="reachNeedsEvent" class="font-semibold text-sun-deep">
                Choose an event to see who this reaches.
            </span>
            <span v-else-if="reach" class="text-ink-soft">
                This will reach <strong class="text-ink">{{ reach.total }}</strong>
                {{ reach.total === 1 ? 'person' : 'people' }}
                (<strong class="text-ink">{{ reach.beneficiaries }}</strong>
                {{ reach.beneficiaries === 1 ? 'participant' : 'participants' }},
                <strong class="text-ink">{{ reach.volunteers }}</strong>
                {{ reach.volunteers === 1 ? 'volunteer' : 'volunteers' }}).
            </span>
        </div>

        <!-- WhatsApp blast toggle — only meaningful when creating (edits don't re-blast) -->
        <label v-if="!props.existingData" for="whatsapp-blast" class="mb-3 flex cursor-pointer select-none items-center gap-2 text-sm text-ink-soft">
            <input
                id="whatsapp-blast"
                v-model="whatsappBlast"
                type="checkbox"
                class="h-4 w-4 shrink-0 cursor-pointer rounded border-line accent-brand"
            />
            <svg class="h-4 w-4 shrink-0 text-teal-deep" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M11.997 2C6.477 2 2 6.476 2 11.994c0 1.96.538 3.793 1.469 5.363L2 22l4.786-1.435A9.947 9.947 0 0011.997 22C17.52 22 22 17.522 22 11.994 22 6.476 17.52 2 11.997 2zm0 18.098a8.07 8.07 0 01-4.337-1.262l-.311-.185-3.214.964.928-3.12-.202-.32a8.069 8.069 0 01-1.237-4.175c0-4.461 3.632-8.093 8.09-8.093 4.458 0 8.09 3.632 8.09 8.093-.001 4.461-3.634 8.098-8.807 8.098z"/>
            </svg>
            <span class="text-ink">Send WhatsApp blast</span>
            <span>(sandbox: recipients must join first)</span>
        </label>

        <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-end">
            <div class="flex flex-col gap-3 md:flex-row md:items-stretch md:w-full lg:w-auto">
            <div class="relative inline-block text-left w-full md:flex-1 lg:w-auto" @keydown="onAudienceKeydown">
                <button
                ref="audienceBtnRef"
                type="button"
                class="ps-input flex items-center justify-between gap-2 text-left
                hover:border-brand focus:border-brand
                focus:outline-none focus:ring-1 focus:ring-brand cursor-pointer transition-shadow duration-200 min-w-[140px]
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
                class="ps-card absolute bottom-full z-50 mb-2 w-full overflow-hidden !rounded-2xl"
                role="listbox"
                >
                <li
                    v-for="(opt, i) in audienceOptions"
                    :key="opt.value"
                    :class="[
                    'px-3 py-2 text-sm cursor-pointer flex items-center justify-between',
                    i === audienceActiveIndex ? 'bg-brand-tint' : '',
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
                class="hover:border-brand focus:border-brand border-line/20
                        focus:outline-none focus:ring-1 focus:ring-brand transition-shadow duration-200 min-w-[140px]"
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
                class="ps-card absolute bottom-full z-50 mb-2 w-full overflow-hidden !rounded-2xl"
                role="listbox"
                >
                <li
                    v-for="(opt, i) in statusOptions"
                    :key="opt"
                    :class="[
                    'px-3 py-2 text-sm cursor-pointer flex items-center justify-between',
                    i === statusActiveIndex ? 'bg-canvas-deep' : '',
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
                        'bg-coral-deep': opt === 'cancelled',
                        'bg-sun-deep': opt === 'rescheduled',
                        'bg-brand': opt === 'update',
                        'bg-lime-deep': opt === 'new_event'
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
            class="ps-btn ps-btn-primary w-full lg:w-auto"
            @click="submit"
            >
            {{ submitting ? (props.existingData ? 'Saving…' : 'Posting…') : (props.existingData ? 'Update' : 'Post') }}
            </button>
        </div>
        </div>
    </div>

    <!-- IMAGE PANEL (hidden on <md) -->
    <div class="order-2 md:order-1 relative bg-canvas-deep md:h-full h-64 hidden md:block">
        <img
        v-if="selectedEventTitle"
        :src="displayImage"
        alt="Event image"
        class="absolute inset-0 h-full w-full object-cover"
        />
        <div v-else class="absolute inset-0 grid place-items-center text-center p-6">
        <div class="space-y-1 text-ink-soft">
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
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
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
const whatsappBlast = ref(true);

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
    { value: 'event_people',       label: 'Participants & volunteers on this event' },
    { value: 'event_participants', label: 'Registered participants on this event' },
    { value: 'event_volunteers',   label: 'Assigned volunteers on this event' },
    { value: 'all_beneficiaries',  label: 'All participants' },
    { value: 'all_volunteers',     label: 'All volunteers' },
    { value: 'everyone',          label: 'Everyone (all participants & volunteers)' },
];
// Audiences that only mean something with an event attached.
const EVENT_SCOPED = ['event_people', 'event_participants', 'event_volunteers'];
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
    cancelled:   'bg-coral-deep text-white border-coral-deep',
    rescheduled: 'bg-sun-deep text-white border-line',
    update:      'bg-brand text-white border-brand',
    new_event: 'bg-lime-deep text-white border-line',
}
const statusBtnClasses = computed(() => {
    const base = 'ps-input flex items-center justify-between gap-2 text-left'
    const neutral = ''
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
            payload.whatsapp_blast = whatsappBlast.value;
            await apiClient.post('/operator/announcements/post', payload);
            showSuccess(
                whatsappBlast.value
                    ? 'Announcement posted! WhatsApp blast sent.'
                    : 'Announcement posted successfully!'
            );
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
