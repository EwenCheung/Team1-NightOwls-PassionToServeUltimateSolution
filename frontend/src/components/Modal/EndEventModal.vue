<template>
  <div
    class="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-md"
    @click="$emit('close')"
  >
    <div class="ps-card !rounded-[1.75rem] my-auto w-full max-w-lg p-6" @click.stop>
      <h2 class="ps-display text-xl">End “{{ preview?.title ?? 'this event' }}”?</h2>
      <p class="text-sm text-ink-soft mt-1.5">
        This releases everything at once and notifies people.
      </p>

      <div v-if="loading" class="py-10 flex justify-center"><LoadingScreen /></div>

      <p v-else-if="error" class="mt-4 text-sm font-semibold text-coral-deep">{{ error }}</p>

      <div v-else class="mt-5 space-y-4">
        <section class="rounded-2xl border-2 border-line/15 bg-canvas-deep/40 p-3">
          <p class="ps-eyebrow !text-ink-soft mb-1.5">Volunteers</p>
          <p v-if="preview.volunteers.to_issue" class="text-sm text-ink">
            <strong>{{ preview.volunteers.to_issue }}</strong>
            {{ preview.volunteers.to_issue === 1 ? 'volunteer' : 'volunteers' }} will receive
            <strong>{{ preview.volunteers.hours_each }}h</strong> each —
            {{ preview.volunteers.hours_total }}h total
          </p>
          <p v-else class="text-sm text-ink-soft">No volunteer hours to release.</p>
          <p v-if="preview.volunteers.already_have" class="text-xs text-ink-soft mt-1">
            {{ preview.volunteers.already_have }} already
            {{ preview.volunteers.already_have === 1 ? 'has' : 'have' }} hours for this event and will be skipped
          </p>
        </section>

        <section class="rounded-2xl border-2 border-line/15 bg-canvas-deep/40 p-3">
          <p class="ps-eyebrow !text-ink-soft mb-1.5">Participants</p>
          <p v-if="preview.participants.to_issue" class="text-sm text-ink">
            <strong>{{ preview.participants.to_issue }}</strong> marked present will receive a
            Certificate of Participation
          </p>
          <p v-else class="text-sm text-ink-soft">No new certificates to issue.</p>
          <p v-if="preview.participants.already_have" class="text-xs text-ink-soft mt-1">
            {{ preview.participants.already_have }} already
            {{ preview.participants.already_have === 1 ? 'has' : 'have' }} one
          </p>
          <!-- The most important line in this dialog: the operator's last
               chance to notice they forgot to take attendance. -->
          <p v-if="preview.participants.not_present" class="mt-2 rounded-xl border-2 border-line bg-coral/20 px-2.5 py-1.5 text-xs font-bold text-ink">
            {{ preview.participants.not_present }} registered but
            <span class="uppercase">not marked present</span> — they will receive nothing
          </p>
        </section>

        <p v-if="!preview.has_ended" class="rounded-xl border-2 border-line bg-sun/30 px-2.5 py-1.5 text-xs font-bold text-ink">
          ⚠ This event hasn’t ended yet (ends {{ formatWhen(preview.end_ts) }})
        </p>

        <p v-if="preview.completed_at" class="text-xs text-ink-soft">
          Already ended on {{ formatWhen(preview.completed_at) }}. Running this again only tops up
          anyone marked present since.
        </p>
      </div>

      <div class="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button class="ps-btn ps-btn-ghost" :disabled="busy" @click="$emit('close')">Cancel</button>
        <button class="ps-btn ps-btn-primary" :disabled="busy || loading || !!error" @click="$emit('confirm')">
          {{ busy ? 'Releasing…' : 'End event & release' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { apiClient } from '@/utils/api'

const props = defineProps({
  eventId: { type: [Number, String], required: true },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'confirm'])

const preview = ref(null)
const loading = ref(true)
const error = ref('')

// Counted server-side rather than from the table's rows: the operator may have
// toggled attendance in another tab, and the "will receive nothing" line is
// only worth showing if it's true right now.
onMounted(async () => {
  try {
    preview.value = await apiClient.get(`/operator/events/${props.eventId}/completion-preview`)
  } catch (e) {
    error.value = e.message || 'Could not load what this will do.'
  } finally {
    loading.value = false
  }
  document.addEventListener('keydown', onEsc)
})
onBeforeUnmount(() => document.removeEventListener('keydown', onEsc))

function onEsc(e) { if (e.key === 'Escape' && !props.busy) emit('close') }

function formatWhen(ts) {
  return new Date(ts).toLocaleString('en-SG', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}
</script>
