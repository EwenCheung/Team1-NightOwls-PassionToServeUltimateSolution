<template>
  <article
    class="relative w-full border shadow-sm overflow-hidden transition-colors"
    :class="unread
      ? 'bg-brand-tint/50 border-l-[6px] border-l-brand border-y-brand/20 border-r-brand/20'
      : 'bg-white'"
  >
    <!-- Status badge -->
    <!-- Passive type label (cancelled / rescheduled / update / new event).
         Not interactive — styled as a tag rather than a filled pill so it
         isn't mistaken for a button. -->
    <div
      v-if="status"
      class="absolute right-2 top-2 select-none rounded-full border-2 px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.08em]"
      :class="statusClasses"
    >
      {{ status }}
    </div>

    <!-- Unread marker. Sits bottom-left so it can't collide with the
         status badge (top-right) or the edit/delete controls below it. -->
    <span
      v-if="unread"
      class="absolute left-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white"
    >
      <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
      {{ t('announcements.new') }}
    </span>
    <div
      v-if="canEdit"
      class="absolute right-2 top-10 flex gap-2"
    >
      <Edit :onClick="editAnnouncement"/>
      <Delete :onClick="deleteAnnouncement" />
    </div>

    <div class="p-4">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="w-[120px] h-[120px] md:w-[178px] md:h-[178px] bg-canvas-deep overflow-hidden flex-shrink-0">
          <img
            v-if="displayImage && !imageLoadError"
            :src="displayImage"
            @error="handleImageError"
            alt="Event photo"
            class="h-full w-full object-cover"
          />
          <div v-else class="h-full w-full grid place-items-center text-xs text-ink-soft">
            Event photo
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <h3 class="break-words text-base font-semibold text-ink">
            {{ title }}
          </h3>

          <ul class="mt-1.5 flex flex-col text-xs text-ink-soft">
            <li class="flex items-center gap-1.5 mb-2">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                      d="M12 8v4l3 3M12 22a10 10 0 110-20 10 10 0 010 20z"/>
              </svg>
              <time :datetime="postedISO">{{ relativeTime }}</time>
            </li>
            <li class="flex items-center gap-1.5">
              <img :src="displayAvatarUrl" @error="handleAvatarError" class="h-6 w-6 rounded-full object-cover" alt="" />
              <span class="truncate">{{ organizer }}</span>
            </li>
          </ul>

          <p class="hidden md:block mt-3 text-sm leading-6 text-ink-soft whitespace-pre-line break-words">
            {{ body }}
          </p>
        </div>
      </div>
      
      <hr class="md:hidden text-ink-soft mt-3">
      <p class="md:hidden mt-3 text-sm leading-6 text-ink-soft whitespace-pre-line break-words">
        {{ body }}
      </p>
    </div>
  </article>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { apiClient } from '@/utils/api'
import Edit from '@/components/Button/EditAnnouncement.vue'
import Delete from '@/components/Button/DeleteAnnouncement.vue'
import defaultAvatar from '@/assets/profile_picture.png'

const { t } = useI18n()

const props = defineProps({
  title:      { type: String, required: true },
  postedAt:   { type: [String, Number, Date], default: () => new Date() }, // ISO or Date
  organizer:  { type: String, default: '' },
  avatarUrl:  { type: String, default: '' },
  image:      { type: String, default: '' },
  body:       { type: String, default: 'Insert Update / News…' },
  status:     { type: String, default: '' }, // e.g. 'Cancelled', 'Postponed'
  audience:   { type: String, default: '' },
  // Unread = the reader has no read row for this announcement yet.
  unread:     { type: Boolean, default: false },
  edit:       { type: Boolean, default: false },
  announcementId: { type: [Number], default: null },
  eventId:    { type: [Number], default: null }
})

const displayAvatarUrl = ref(props.avatarUrl || defaultAvatar)
const displayImage = ref(props.image)
const imageLoadError = ref(false)

function handleAvatarError() {
  displayAvatarUrl.value = defaultAvatar
}

function handleImageError() {
  imageLoadError.value = true
}

const emit = defineEmits(['edit', 'delete'])

const postedDate = computed(() => new Date(props.postedAt))
const postedISO  = computed(() => postedDate.value.toISOString())

const eventStartDate = ref(null)

// simple relative time (2 hours ago, etc.)
const relativeTime = computed(() => {
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  const diffMs = postedDate.value - new Date()
  const mins = Math.round(diffMs / 60000)
  const hrs  = Math.round(mins / 60)
  const days = Math.round(hrs / 24)
  if (Math.abs(mins) < 60) return rtf.format(mins, 'minute')
  if (Math.abs(hrs)  < 24) return rtf.format(hrs, 'hour')
  return rtf.format(days, 'day')
})

// badge color by status
// Soft tinted labels, not solid saturated pills. A filled purple pill in a
// card corner reads as a button — purple is the primary action colour
// everywhere else in the app — but this is a passive type label and isn't
// clickable. Tinted background + same-hue text is the conventional way to
// signal "status", and it leaves solid purple free for the unread marker,
// which IS meant to grab attention.
const statusClasses = computed(() => {
  const map = {
    // main's tinted-pill shape is kept (it carries a text colour, not just a
    // fill) and re-expressed in the token palette.
    Cancelled:   'bg-coral/20 text-coral-deep border-coral/40',
    Rescheduled: 'bg-sun/25 text-sun-deep border-sun/50',
    Update:      'bg-brand-tint text-brand-deep border-brand/25',
    'New Event': 'bg-lime-tint text-lime-deep border-lime-deep/30',
  }
  return map[props.status] || 'bg-canvas-deep text-ink-soft border-line/15'
})

// Check if event has started
const hasEventStarted = computed(() => {
  if (!eventStartDate.value) return false
  const now = new Date().getTime()
  const eventStartTime = new Date(eventStartDate.value).getTime()
  return eventStartTime < now
})

// Disable editing if event has started
const canEdit = computed(() => props.edit && !hasEventStarted.value)

function editAnnouncement(){
  emit('edit', {
    id: props.announcementId,
    title: props.title,
    description: props.body,
    type: props.status,
    audience: props.audience,
    photo: props.image,
    event_id: props.eventId,
    organizer: props.organizer
  })
}

function deleteAnnouncement(){
  emit('delete', {
    id: props.announcementId,
    title: props.title
  })
}

async function getEventStartDate() {
  try {
    if (!props.eventId) {
      console.log('No eventId provided')
      return
    }
    const response = await apiClient.get(`/operator/events/eventID?event_id=${props.eventId}`)
    const event = response[0];
    eventStartDate.value = event?.start_ts
  } catch (error) {
    console.error('Error fetching event start date:', error)
    eventStartDate.value = null
  }
}

onMounted(() => {
  if (props.eventId) {
    getEventStartDate()
  }
})
</script>