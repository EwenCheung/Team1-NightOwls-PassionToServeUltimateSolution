<template>
  <div class="min-h-screen bg-canvas">
    <PublicNav />
    <main class="max-w-3xl mx-auto px-4 py-8">
      <StateBlock v-if="loading" variant="loading" title="Loading event" />
      <StateBlock v-else-if="error" variant="error" title="We couldn't find this event" :description="error">
        <RouterLink to="/" class="ps-btn ps-btn-primary">Back to home</RouterLink>
      </StateBlock>

      <template v-else-if="event">
        <img v-if="event.poster" :src="event.poster" alt="" class="mb-6 h-56 w-full rounded-2xl border-2 border-line object-cover sm:h-72" />

        <p class="ps-eyebrow mb-3 text-teal-deep">
          <span class="h-1.5 w-1.5 rounded-full bg-teal-deep" aria-hidden="true"></span>
          {{ event.category ? formatCategory(event.category) : 'Event' }}
        </p>
        <h1 class="ps-display mb-3 text-[clamp(1.75rem,5vw,2.75rem)]">{{ event.title }}</h1>
        <p v-if="event.subheader" class="mb-4 text-base text-ink-soft">{{ event.subheader }}</p>

        <div class="ps-card mb-6 flex flex-col gap-2 p-5 text-sm">
          <p><span class="font-bold">When:</span> {{ formatDateRange(event.start_ts, event.end_ts) }}</p>
          <p v-if="event.location"><span class="font-bold">Where:</span> {{ event.location }}</p>
        </div>

        <div v-if="event.description" class="ps-card mb-6 p-5">
          <h2 class="ps-eyebrow mb-2">About this event</h2>
          <p class="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{{ event.description }}</p>
        </div>

        <!-- Two ways to take part, chosen here rather than on the browse list:
             this is the first point where someone has actually read what the
             event is. The volunteer option only renders when the event takes
             volunteers at all — an option that always refuses is worse than
             no option. -->
        <div class="ps-card p-5">
          <p v-if="signupError" class="mb-3 text-sm font-semibold text-coral-deep">{{ signupError }}</p>

          <p v-if="alreadyRegistered" class="text-sm font-semibold text-teal-deep">
            You're signed up for this event — see it in
            <RouterLink to="/eventcalendar" class="underline">My Events</RouterLink>.
          </p>
          <p v-else-if="volunteered" class="text-sm font-semibold text-teal-deep">
            You're volunteering for this event — see it in
            <RouterLink to="/volunteer/shifts" class="underline">My Shifts</RouterLink>.
          </p>

          <template v-else>
            <p class="ps-eyebrow mb-3">How would you like to take part?</p>
            <div class="flex flex-col gap-2 sm:flex-row">
              <button
                @click="handleSignUp"
                :disabled="signingUp || participantFull"
                class="ps-btn ps-btn-primary flex-1"
              >
                {{ participantFull ? 'Participant places full' : (signingUp ? 'Checking…' : 'Join as a participant') }}
              </button>

              <button
                v-if="takesVolunteers"
                @click="handleVolunteer"
                :disabled="signingUp || volunteerFull"
                class="ps-btn ps-btn-teal flex-1"
              >
                {{ volunteerFull ? 'Volunteer places full' : (signingUp ? 'Checking…' : 'Help out as volunteer') }}
              </button>
            </div>

            <!-- A full event used to be a dead end on both doors. Offering to
                 come back to someone keeps the intent, and tells the organiser
                 there was more demand than places. -->
            <p v-if="participantFull && volunteerFull" class="mt-3 text-sm text-ink-soft">
              This one's full — but
              <RouterLink to="/browse" class="font-semibold text-teal-deep underline-offset-4 hover:underline">
                there's usually something else coming up
              </RouterLink>.
            </p>

            <p v-if="!user" class="mt-2 text-xs text-ink-soft">
              You'll need to log in or create a free account first — we'll bring you straight back here.
            </p>
          </template>
        </div>
      </template>
    </main>

    <Transition name="fade-backdrop" appear>
      <div v-if="showRegFormModal" class="fixed inset-0 z-[110] bg-ink/45 backdrop-blur-sm"></div>
    </Transition>
    <RegistrationFormModal
      v-if="showRegFormModal"
      :event-id="event?.event_id"
      :event-title="event?.title"
      :form-id="event?.form_id"
      @close="showRegFormModal = false"
      @submitted="handleRegistrationSubmitted"
      @already-registered="handleRegistrationSubmitted"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicNav from "@/components/Public/PublicNav.vue"
import StateBlock from '@/components/StateBlock.vue'
import RegistrationFormModal from '@/components/Modal/RegistrationFormModal.vue'
import { apiClient } from '@/utils/api'
import { SG_TZ } from '@/utils/datetime'
import { useAuth } from '@/composables/useAuth'

const route = useRoute()
const router = useRouter()
const { user, loadOnce } = useAuth()

const event = ref(null)
const loading = ref(true)
const error = ref('')
const signingUp = ref(false)
const signupError = ref('')
const showRegFormModal = ref(false)
const alreadyRegistered = ref(false)
const volunteered = ref(false)

// An event that was never set up to take volunteers has no volunteer route in,
// so the button isn't rendered at all. "Full" is a different state: the event
// does want volunteers, there just aren't places left — worth showing, because
// it tells you the option exists and why you can't take it.
const takesVolunteers = computed(() => (event.value?.max_volunteers ?? 0) > 0)
const volunteerFull = computed(() =>
  takesVolunteers.value && (event.value?.num_volunteers ?? 0) >= event.value.max_volunteers
)
// max_signups of 0/null means "no cap", not "no places".
const participantFull = computed(() =>
  !!event.value?.max_signups && (event.value?.num_signups ?? 0) >= event.value.max_signups
)

onMounted(async () => {
  try {
    const rows = await apiClient.get(`/public/events/${route.params.id}`)
    event.value = Array.isArray(rows) ? rows[0] : rows
  } catch (e) {
    error.value = e.status === 404
      ? "This event doesn't exist or isn't open yet."
      : (e.message || 'Failed to load this event.')
  } finally {
    loading.value = false
  }

  // Landing here straight after a login round trip means the intent was
  // already stated before being interrupted — resume it rather than making
  // someone press the same button a second time. Volunteering completes
  // outright; joining as a participant still needs its form, so that reopens
  // the form rather than submitting anything on their behalf.
  const resume = route.query.as
  if (resume === 'volunteer' || resume === 'member') {
    await loadOnce().catch(() => {})
    if (resume === 'volunteer' && user.value?.role === 'volunteer') {
      await submitVolunteerSignup()
    } else if (resume === 'member' && user.value?.role === 'beneficiary' && event.value) {
      showRegFormModal.value = true
    }
  }
})

async function handleSignUp() {
  signupError.value = ''
  signingUp.value = true
  try {
    // The router guard already calls loadOnce() before this page finishes
    // navigating, but that's a best-effort background fetch — a fast click
    // right after landing here (e.g. from a QR code) can beat it. Awaiting
    // it again here is a no-op once it's resolved (loadOnce() memoizes),
    // so this just closes that race instead of trusting timing.
    await loadOnce().catch(() => {})
  } finally {
    signingUp.value = false
  }

  if (!user.value) {
    // as=member does two jobs: it tells the login page which of the two doors
    // to open on arrival, and it survives the round trip so coming back here
    // reopens the registration form instead of dropping the person on an
    // event page with no memory of what they just clicked.
    router.push({ name: 'login', query: { redirect: `${route.path}?as=member`, as: 'member' } })
    return
  }
  if (user.value.role !== 'beneficiary') {
    signupError.value = `You're signed in as a ${roleLabel(user.value.role)}. Joining an event needs a member account.`
    return
  }
  showRegFormModal.value = true
}

// Mirrors handleSignUp, but volunteering has no registration form — the
// assignment is created directly, so the only gate is being a signed-in
// volunteer.
async function handleVolunteer() {
  signupError.value = ''
  signingUp.value = true
  try {
    await loadOnce().catch(() => {})
  } finally {
    signingUp.value = false
  }

  if (!user.value) {
    // as=volunteer tells the login page which door to open, and survives the
    // round trip so this page can finish the sign-up on the way back.
    router.push({ name: 'login', query: { redirect: `${route.path}?as=volunteer`, as: 'volunteer' } })
    return
  }
  if (user.value.role !== 'volunteer') {
    signupError.value = `You're signed in as a ${roleLabel(user.value.role)}. Volunteering needs a volunteer account.`
    return
  }
  await submitVolunteerSignup()
}

async function submitVolunteerSignup() {
  signingUp.value = true
  try {
    await apiClient.post(`/volunteer/opportunities/${route.params.id}/signup`)
    volunteered.value = true
  } catch (e) {
    // Already signed up is the same end state the person asked for, so it
    // reads as success rather than as an error they have to interpret.
    if (e.status === 409) volunteered.value = true
    else signupError.value = e.message || 'Could not sign you up as a volunteer.'
  } finally {
    signingUp.value = false
  }
}

function handleRegistrationSubmitted() {
  showRegFormModal.value = false
  alreadyRegistered.value = true
}

function formatDateRange(start, end) {
  const opts = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: SG_TZ }
  const s = new Date(start).toLocaleString('en-SG', opts)
  const e = new Date(end).toLocaleString('en-SG', opts)
  return s === e ? s : `${s} – ${e}`
}

// The raw role identifiers ('beneficiary', 'operator') were being printed
// straight into this message. They're database values, not words we show.
function roleLabel(role) {
  return { beneficiary: 'member', volunteer: 'volunteer', operator: 'organiser' }[role] || role
}

function formatCategory(c) {
  return c.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}
</script>
