<template>
  <div class="min-h-screen bg-canvas">
    <Header :show-nav="false" :show-profile="false" />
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

        <div class="ps-card p-5">
          <p v-if="signupError" class="mb-3 text-sm font-semibold text-coral-deep">{{ signupError }}</p>
          <p v-if="alreadyRegistered" class="text-sm font-semibold text-teal-deep">
            You're signed up for this event — see it in
            <RouterLink to="/eventcalendar" class="underline">My Calendar</RouterLink>.
          </p>
          <template v-else>
            <button @click="handleSignUp" :disabled="signingUp" class="ps-btn ps-btn-primary w-full sm:w-auto">
              {{ signingUp ? 'Checking…' : 'Sign up for this event' }}
            </button>
            <p v-if="!user" class="mt-2 text-xs text-ink-soft">You'll need to log in or create a free account first.</p>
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
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '@/components/Header/Header.vue'
import StateBlock from '@/components/StateBlock.vue'
import RegistrationFormModal from '@/components/Modal/RegistrationFormModal.vue'
import { apiClient } from '@/utils/api'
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
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  if (user.value.role !== 'beneficiary') {
    signupError.value = `You're signed in as a ${user.value.role}. Sign up for events from a member account.`
    return
  }
  showRegFormModal.value = true
}

function handleRegistrationSubmitted() {
  showRegFormModal.value = false
  alreadyRegistered.value = true
}

function formatDateRange(start, end) {
  const opts = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
  const s = new Date(start).toLocaleString('en-SG', opts)
  const e = new Date(end).toLocaleString('en-SG', opts)
  return s === e ? s : `${s} – ${e}`
}

function formatCategory(c) {
  return c.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())
}
</script>
