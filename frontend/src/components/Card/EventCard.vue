<template>
  <div class="group/card relative cursor-pointer h-full"
      @click="student ? view() : goToEvent()">

      <!-- Registered badge. The tick is carried alongside the colour so the
           state survives for anyone who can't distinguish the lime fill. -->
      <div
        v-if="registered"
          class="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border-2 border-line
                 bg-lime px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink"
      >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clip-rule="evenodd"/>
          </svg>
          You're going
      </div>

      <div
        v-if="clubregistered"
          class="absolute top-3 left-3 z-10 rounded-full border-2 border-line bg-white px-3 py-1
                 text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink"
        >
        {{ registeredCount }} Registered
      </div>

      <!-- Favorite -->
      <div
        class="group absolute right-3 top-3 z-10 flex min-h-11 items-center gap-1 rounded-full border-2 border-line px-2.5 py-1"
        :class="student ? 'bg-white/90 hover:bg-white cursor-pointer' : 'bg-white'"
        @click.stop="student ? $emit('toggle-fav') : goToEvent()"
      >
        <span v-if="favoriteCount !== null" class="text-sm font-bold text-ink">{{ favoriteCount }}</span>
        <button class="grid h-7 w-7 place-items-center rounded-full" aria-label="Save event">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="h-5 w-5 transition-all duration-200"
            :class="isFavorite || role === 'operator' ? 'fill-coral stroke-coral-deep scale-110' : 'fill-none stroke-ink-soft group-hover:stroke-coral-deep'"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>
          </svg>
        </button>
      </div>
      <CardContainer class="h-full" container-class="h-full">
        <CardBody class="h-full flex flex-col">
        
            <!-- Poster -->
            <CardItem class="ps-dots h-44 w-full shrink-0 bg-canvas-deep relative overflow-hidden border-b-2 border-line" :translate-z="30">
              <img
                v-if="displayPoster && !posterLoadError"
                :src="displayPoster"
                @error="handlePosterError"
                alt=""
                class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.06]"
              />
              <div
                v-else
                class="grid h-full w-full place-items-center gap-1 text-center"
              >
                <span class="ps-eyebrow text-brand/70">Event poster</span>
              </div>
              <div
                v-if="displayPoster && !posterLoadError"
                class="pointer-events-none absolute inset-0 flex items-end justify-center bg-ink/65 pb-6
                       opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
              >
                <p class="translate-y-4 text-sm font-bold text-white transition-transform duration-300 group-hover/card:translate-y-0">
                  {{ student ? "See what's happening →" : 'Click to view responses'}}
                </p>
              </div>

            </CardItem>
        
            <!-- Content -->
            <div class="p-4 flex-1 flex flex-col" style="transform-style: preserve-3d;">
              <CardItem :translate-z="50"
                class="ps-display text-[1.375rem] break-words line-clamp-2 min-h-[3.25rem]">
                {{ title }}
              </CardItem>
              <CardItem :translate-z="50"
                class="mt-1 text-sm text-ink-soft break-words line-clamp-1 min-h-[1.25rem]">
                {{ subheader }}
              </CardItem>

              <!-- Meta -->
              <CardItem
                as="ul"
                :translate-z="30"
                class="mt-3 space-y-1.5 text-sm text-ink-soft">
    
                <li class="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M5.25 9.62502C4.84167 9.62502 4.49653 9.48405 4.21458 9.2021C3.93264 8.92016 3.79167 8.57502 3.79167 8.16669C3.79167 7.75835 3.93264 7.41321 4.21458 7.13127C4.49653 6.84933 4.84167 6.70835 5.25 6.70835C5.65833 6.70835 6.00347 6.84933 6.28542 7.13127C6.56736 7.41321 6.70833 7.75835 6.70833 8.16669C6.70833 8.57502 6.56736 8.92016 6.28542 9.2021C6.00347 9.48405 5.65833 9.62502 5.25 9.62502ZM2.91667 12.8334C2.59583 12.8334 2.32118 12.7191 2.09271 12.4906C1.86424 12.2622 1.75 11.9875 1.75 11.6667V3.50002C1.75 3.17919 1.86424 2.90453 2.09271 2.67606C2.32118 2.44759 2.59583 2.33335 2.91667 2.33335H3.5V1.16669H4.66667V2.33335H9.33333V1.16669H10.5V2.33335H11.0833C11.4042 2.33335 11.6788 2.44759 11.9073 2.67606C12.1358 2.90453 12.25 3.17919 12.25 3.50002V11.6667C12.25 11.9875 12.1358 12.2622 11.9073 12.4906C11.6788 12.7191 11.4042 12.8334 11.0833 12.8334H2.91667ZM2.91667 11.6667H11.0833V5.83335H2.91667V11.6667Z" fill="#767676"/>
                  </svg>
                  <span>
                    {{ localDate(start) }} –
                    {{ localDate(end) }}
                    | {{ localTime(start) }} -
                    {{ localTime(end) }}
                  </span>
                </li>
                <li class="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M7 7.00002C7.32083 7.00002 7.59548 6.88578 7.82395 6.65731C8.05243 6.42884 8.16666 6.15419 8.16666 5.83335C8.16666 5.51252 8.05243 5.23787 7.82395 5.0094C7.59548 4.78092 7.32083 4.66669 7 4.66669C6.67916 4.66669 6.40451 4.78092 6.17604 5.0094C5.94756 5.23787 5.83333 5.51252 5.83333 5.83335C5.83333 6.15419 5.94756 6.42884 6.17604 6.65731C6.40451 6.88578 6.67916 7.00002 7 7.00002ZM7 11.2875C8.18611 10.1986 9.06597 9.2094 9.63958 8.31981C10.2132 7.43023 10.5 6.6403 10.5 5.95002C10.5 4.8903 10.1621 4.02259 9.48645 3.3469C8.81076 2.6712 7.98194 2.33335 7 2.33335C6.01805 2.33335 5.18923 2.6712 4.51354 3.3469C3.83784 4.02259 3.49999 4.8903 3.49999 5.95002C3.49999 6.6403 3.7868 7.43023 4.36041 8.31981C4.93402 9.2094 5.81388 10.1986 7 11.2875ZM7 12.8334C5.43472 11.5014 4.26562 10.2643 3.4927 9.12189C2.71979 7.97953 2.33333 6.92224 2.33333 5.95002C2.33333 4.49169 2.80243 3.32988 3.74062 2.4646C4.67881 1.59933 5.76527 1.16669 7 1.16669C8.23472 1.16669 9.32118 1.59933 10.2594 2.4646C11.1976 3.32988 11.6667 4.49169 11.6667 5.95002C11.6667 6.92224 11.2802 7.97953 10.5073 9.12189C9.73437 10.2643 8.56527 11.5014 7 12.8334Z" fill="#79747E"/>
                  </svg>
                  <span class="line-clamp-1">{{ where }}</span>
                </li>
              </CardItem>
        
              <!-- Tags + CTA -->
              <CardItem :translate-z="30"
                class="mt-auto pt-2 flex items-center justify-between"
                >
                <template v-if="student">
                  <div>
                    <!-- Same two numbers as before, said as momentum rather
                         than as a fraction. "18 going · 12 spots left" invites;
                         "18 / 30" is a status readout, and "0 / 30" actively
                         discourages the first person to arrive. -->
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-sm inline-flex items-center gap-2 font-semibold" :class="attendance.tone">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-teal-deep" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
                        </svg>
                        {{ attendance.text }}
                      </span>
                      <span
                        v-if="soonLabel"
                        class="inline-flex items-center rounded-full border-2 border-line bg-sun px-2.5 py-0.5 text-[0.6875rem] font-bold text-ink"
                      >{{ soonLabel }}</span>
                    </div>
                    <div v-if="interestTagLabels.length" class="flex flex-wrap gap-1.5 mt-1.5">
                      <CBD
                        v-for="t in interestTagLabels"
                        :key="t"
                        :label="t"
                        class="text-xs pointer-events-none"
                      />
                    </div>
                  </div>
                </template>
            
                <template v-else>
                  <div class="flex flex-col gap-1 w-full">
                    <span class="text-sm inline-flex items-center gap-2 font-semibold text-ink-soft">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-teal-deep" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
                      </svg>
                      {{ numSignups }} / {{ maxSignups }}
                    </span>
                    
                  <div class="flex items-center justify-between w-full">
                    <CBD 
                      :label="statusLabel" 
                      :class="['text-xs pointer-events-none', statusClass]" 
                    />
                  </div>
                  </div>
                </template>
              </CardItem>
    
              <div v-if="student" class="mt-3 flex items-center justify-between gap-3" style="transform-style: preserve-3d;">
                <CardItem :translate-z="30"
                  class="ps-eyebrow text-[0.625rem]">
                  By {{ organizer }}
                </CardItem>

                <!-- Circular action affordance. The whole card is already the
                     click target, so this is decorative reinforcement rather
                     than a second control — hidden from assistive tech. -->
                <CardItem :translate-z="60" class="ps-btn-circle !h-10 !w-10 shrink-0" aria-hidden="true">
                  <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6"/>
                  </svg>
                </CardItem>
              </div>
            </div>
        </CardBody>
      </CardContainer>
  </div>

</template>

<script setup>
import { SG_TZ } from '@/utils/datetime'
import CBD from '@/components/Button/CBD.vue'
import { computed, ref } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { CardContainer, CardBody, CardItem } from "@/components/ui/card-3d";
import { ALL_INTEREST_TAGS } from '@/constants/interests'

const { role } = useAuth()
import { useRouter } from 'vue-router';

const emit = defineEmits(['view', 'toggle-fav'])
const view = () => emit('view', { ...props })
const router = useRouter()

const props = defineProps({
  // display props
  event: Object,
  title: { type: String, required: true },
  subheader: { type: String, default: '' },
  description: { type: String, default: '' },
  where: { type: String, default: '' },
  tag: { type: String, default: '' },
  interestTags: { type: Array, default: () => [] },
  organizer: { type: String, default: '' },
  poster: { type: String, default: '' },
  student: { type: Boolean, default: true },
  start: { type: String, required: true },
  end:   { type: String, required: true },
  registered: { type: Boolean, default: false },
  isFavorite: { type: Boolean, default: false },
  favoriteCount: { type: Number, default: null },
  clubregistered: { type: Boolean, default: false },
  registeredCount: { type: Number, default: 0 },
  numSignups: { type: Number, default: 0},
  maxSignups: { type: Number, default: 100}
})

const displayPoster = ref(props.poster)
const posterLoadError = ref(false)

const interestTagLabels = computed(() =>
  (props.interestTags || []).map(
    (value) => ALL_INTEREST_TAGS.find((t) => t.value === value)?.label ?? value
  )
)

function handlePosterError() {
  posterLoadError.value = true
}

// Spots-left framing. Deliberately silent about capacity when maxSignups is
// the default 100 stand-in and nobody has signed up — inventing scarcity for a
// brand-new event would be a lie, and "be the first" is the better invitation.
const attendance = computed(() => {
  const going = props.numSignups ?? 0
  const max = props.maxSignups ?? 0
  const left = max > 0 ? Math.max(0, max - going) : null

  if (left === 0 && max > 0) return { text: `Full · ${going} going`, tone: 'text-ink-soft' }
  if (going === 0) return { text: 'Be the first to sign up', tone: 'text-teal-deep' }
  if (left !== null && left <= Math.max(1, Math.round(max * 0.2))) {
    return { text: `Filling up — ${left} spot${left === 1 ? '' : 's'} left`, tone: 'text-coral-deep' }
  }
  if (left !== null) return { text: `${going} going · ${left} spots left`, tone: 'text-ink-soft' }
  return { text: `${going} going`, tone: 'text-ink-soft' }
})

// Urgency without a countdown clock. Only fires inside 7 days, so it stays
// meaningful rather than decorating every card in the grid.
const soonLabel = computed(() => {
  const start = new Date(props.start)
  const now = new Date()
  if (start < now) return ''
  // Compare calendar days in SG, not raw hours — an event tomorrow evening is
  // under 24h away but is still "Tomorrow", not "Today".
  const sgDay = (d) => Date.parse(d.toLocaleDateString('en-US', { timeZone: SG_TZ }))
  const days = Math.round((sgDay(start) - sgDay(now)) / 864e5)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days < 7) return 'This week'
  return ''
})

const statusLabel = computed(() => {
  const now = new Date()
  const start = new Date(props.start)
  const end = new Date(props.end)

  if (now < start) return 'Upcoming'
  if (now >= start && now <= end) return 'Ongoing'
  return 'Past'
})

function localDate(str) {
  if (!str) return ''
  // Keep Z to properly convert UTC to local time
  return new Date(str).toLocaleDateString('en-GB', { timeZone: SG_TZ })
}

function localTime(str) {
  if (!str) return ''
  // Keep Z to properly convert UTC to local time
  return new Date(str).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: SG_TZ })
}

const statusClass = computed(() => {
  switch (statusLabel.value) {
    case 'Upcoming': return '!bg-brand-tint !border-brand/30 !text-brand-deep'
    case 'Ongoing':  return '!bg-lime !border-line !text-ink'
    default:         return '!bg-canvas-deep !border-line/20 !text-ink-soft'
  }
})

function goToEvent(){
  router.push({ name: 'operatorevents', params: { eventId: props.event.id } });
}

</script>