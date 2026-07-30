<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[100]"
    @click="closeOnBackdrop && handleClose()">

      <!-- dialog -->
      <div class="absolute inset-0 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div @click.stop
          class="w-full max-w-3xl bg-white rounded-2xl shadow-xl overflow-hidden
                 max-h-[calc(100dvh-2rem)] md:max-h-[calc(100dvh-4rem)] flex flex-col"
        >
          <!-- Poster + close (non-scrolling header) -->
          <div class="relative shrink-0">
            <div class="w-full h-40 sm:h-56 md:h-64 bg-neutral-100 flex items-center justify-center text-neutral-400">
              <img v-if="event?.poster" :src="event.poster" class="w-full h-full object-cover" alt="" />
              <span v-else>event poster</span>
            </div>

            <button
              class="absolute top-3 right-3 sm:top-4 sm:right-4 bg-white rounded-full shadow flex items-center justify-center
                      w-9 h-9 hover:bg-gray-100 transition"
              aria-label="Close"
              @click="handleClose"
            >
              <svg xmlns="http://www.w3.org/2000/svg"
                   viewBox="0 0 24 24"
                   fill="none"
                   stroke="currentColor"
                   stroke-width="2"
                   stroke-linecap="round"
                   stroke-linejoin="round"
                   class="w-4 h-4 text-gray-700">
                <path d="M6 6l12 12M6 18L18 6" />
              </svg>
            </button>

            <!-- Registered chip -->
            <span
              v-if="event?.registered"
              class="absolute top-3 left-3 px-3 py-1 rounded-md text-xs font-medium bg-purple-600 text-neutral-100"
            >
              Registered
            </span>
          </div>

          <!-- Scrollable content area -->
          <div class="flex-1 overflow-y-auto" ref="scrollContainer">
            <div class="grid grid-cols-1 md:grid-cols-12">
              <div class="md:col-span-12 p-6 pb-2">
                <!-- Title row with fav -->
                <div class="flex items-start justify-between gap-3 fade-in-scoll">
                  <div>
                    <h2 class="text-2xl font-semibold leading-tight text-neutral-900">
                      {{ event?.title }}
                    </h2>
                    <p class="text-neutral-500 mt-1">
                      {{ event?.subheader }}
                    </p>
                  </div>

                  <!-- Fave button -->
                  <button
                    class="shrink-0 p-2 rounded-full hover:bg-neutral-100 leading-none"
                    :aria-pressed="!!event?.isFavorite"
                    aria-label="Toggle favourite"
                    @click="$emit('toggle-fav')"
                  >
                    <!-- outline when not favourite -->
                    <svg v-if="!event?.isFavorite"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="w-6 h-6 text-neutral-300 inline-block align-middle"
                        preserveAspectRatio="xMidYMid meet">
                      <path d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"/>
                    </svg>

                    <!-- solid when favourite -->
                    <svg v-else
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        class="w-6 h-6 text-rose-500 inline-block align-middle"
                        preserveAspectRatio="xMidYMid meet">
                      <path d="M12.001 4.529c2.349-3.532 8.999-2.037 8.999 3.72 0 5.151-5.4 8.86-8.242 10.513a1.5 1.5 0 0 1-1.514 0C8.402 17.109 3 13.4 3 8.249c0-5.756 6.651-7.251 9.001-3.72z"/>
                    </svg>
                  </button>
                </div>

                <!-- Meta list -->
                <ul class="mt-4 space-y-2 text-neutral-700 text-sm fade-in-scroll">
                  <!-- Date -->
                  <li class="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none"
                        viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"
                        class="w-4 h-4 text-neutral-500">
                      <path stroke-linecap="round" stroke-linejoin="round"
                            d="M6.75 3v2.25M17.25 3v2.25M3 8.25h18M4.5 21h15A1.5 1.5 0 0021 19.5v-11.25A1.5 1.5 0 0019.5 6.75H4.5A1.5 1.5 0 003 8.25v11.25A1.5 1.5 0 004.5 21z" />
                    </svg>
                    <span>{{ fmtDate(event?.start) }} - {{ fmtDate(event?.end) }}</span>
                  </li>

                  <!-- Time -->
                  <li class="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none"
                        viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"
                        class="w-4 h-4 text-neutral-500">
                      <path stroke-linecap="round" stroke-linejoin="round"
                            d="M12 6v6l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{{ fmtTime(event?.start) }} - {{ fmtTime(event?.end) }}</span>
                  </li>

                  <!-- Location -->
                  <li class="flex items-center gap-2 leading-none">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      class="w-4 h-4 text-neutral-500 flex-shrink-0 inline-block align-middle"
                      preserveAspectRatio="xMidYMid meet">
                      <path d="M19.5 10.5c0 7.5-7.5 10.5-7.5 10.5S4.5 18 4.5 10.5a7.5 7.5 0 1 1 15 0z"/>
                      <circle cx="12" cy="10.5" r="2.25"/>
                    </svg>
                    <span>{{ event?.where }}</span>
                  </li>

                  <!-- Organizer + Follow -->
                  <li class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none"
                           viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"
                           class="w-4 h-4 text-neutral-500">
                        <path stroke-linecap="round" stroke-linejoin="round"
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14.75a8.25 8.25 0 00-8.25 8.25h16.5a8.25 8.25 0 00-8.25-8.25z" />
                      </svg>
                      <span class="font-medium">{{ event?.organizer }}</span>
                    </div>

                    <button
                      class="px-3 py-1.5 rounded-md text-sm"
                      @click="$emit('toggle-follow')"
                      :class="event?.isFollowingOrganizer ? 'bg-purple-700 text-white hover:brightness-95' : 'border border-purple-700 bg-transparent text-purple-700 hover:bg-purple-50'"
                    >
                      {{ event?.isFollowingOrganizer ? 'Following' : '+ Follow' }}
                    </button>
                  </li>

                  <li class="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
                    </svg>
                    <span>
                      {{ event?.numSignups }} / {{ event?.maxSignups}} 
                    </span>
                  </li>
                </ul>
              </div>

              <!-- Description -->
              <div class="md:col-span-12 px-6 pb-6 fade-in-scroll">
                <h3 class="mt-4 mb-2 font-semibold">About this event</h3>
                <!-- Let the overall middle area scroll; remove inner fixed height -->
                <div class="pr-2 text-neutral-700 text-sm leading-relaxed">
                  <p v-if="event?.description" class="whitespace-pre-line">
                    {{ event.description }}
                  </p>
                  <p v-else class="text-neutral-400">No description provided.</p>
                </div>

                <!-- Tag + tiny member avatar -->
                <div class="flex items-center gap-3 mt-4 mb-2">
                  <CBD v-if="event?.tag" :label="event.tag" class="text-xs mb-2" />
                  <img
                    v-if="event?.memberAvatarUrl"
                    :src="event.memberAvatarUrl"
                    class="w-7 h-7 rounded-full border"
                    alt="member"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Footer CTA (non-scrolling footer) -->
          <footer class="flex justify-end gap-3 px-6 py-4 border-t shrink-0 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/70">
            <InteractiveHoverButton
              ref="registerButtonRef"
              :disabled="event?.registering || (!event?.registered && event?.numSignups >= event?.maxSignups) || hasEventStarted"
              @click="handleRegisterClick"
              :text="
                event?.registering
                  ? 'Processing…'
                  : hasEventStarted || hasEventEnded
                  ? 'Event Started'
                  : event?.registered
                  ? 'Unregister'
                  : event?.numSignups >= event?.maxSignups
                  ? 'Fully Registered'
                  : 'Sign up for the event'
              "
            />
          </footer>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import CBD from '../Button/CBD.vue'
import InteractiveHoverButton from '../ui/interactive-hover-button/InteractiveHoverButton.vue'

const props = defineProps({
  event: {
    type: Object,
    default: null,
  },
  closeOnBackdrop: { type: Boolean, default: true },
  hasOverlayModal: { type: Boolean, default: false },
})

const scrollContainer = ref(null)

const hasEventStarted = computed(() => {
  if (!props.event?.start) return false
  const now = new Date()
  const start = new Date(props.event.start)
  return now >= start
})

const hasEventEnded = computed(() => {
  if (!props.event?.end) return false
  const now = new Date()
  const end = new Date(props.event.end)
  return now > end
})

const emit = defineEmits(['close', 'toggle-fav', 'toggle-follow', 'register', 'show-registration-form'])

function fmtDate(str) {
  if (!str) return ''
  // Keep Z to properly convert UTC to local time
  return new Date(str).toLocaleDateString('en-GB')
}

function fmtTime(str) {
  if (!str) return ''
  // Keep Z to properly convert UTC to local time
  return new Date(str).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function handleClose() { emit('close') }

function handleRegisterClick() {
  // If the event has a custom form and user is not already registered, show the form modal
  if (props.event?.formId && !props.event?.registered) {
    emit('show-registration-form')
  } else {
    // Otherwise, use the default registration flow (for unregistering or events without forms)
    emit('register')
  }
}
const onEsc = (e) => {
  if (e.key === 'Escape' && !props.hasOverlayModal) {
    emit('close')
  }
}
onMounted(() => {
  window.addEventListener('keydown', onEsc)

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('fade-in-visible')
        }
      })
    },
    {
      root: scrollContainer.value,
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    }
  )
  
  const elements = scrollContainer.value?.querySelectorAll('.fade-in-scroll')
  elements?.forEach(el => observer.observe(el))
  
  scrollContainer.value._observer = observer
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onEsc)
  scrollContainer.value?._observer?.disconnect()
})

</script>

<style scoped>
.fade-in-scroll {
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.6s ease-out, transform 0.6s ease-out;
}

.fade-in-visible {
  opacity: 1;
  transform: translateY(0);
}


</style>