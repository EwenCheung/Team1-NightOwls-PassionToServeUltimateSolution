<template>
  <div class="ps-card p-5">
    <p class="ps-eyebrow">Share your photos</p>
    <p class="mt-1 text-sm leading-6 text-ink-soft">
      Add photos from this event. Uploads stay private while an organiser
      reviews them. You can remove yours at any time.
    </p>

    <label class="ps-label mt-4" for="event-photo-reflection">
      What did this moment mean to you? <span class="font-normal">(optional)</span>
    </label>
    <textarea
      id="event-photo-reflection"
      v-model="reflection"
      maxlength="500"
      rows="3"
      class="ps-input resize-none"
      placeholder="Share what happened or how the event felt. The AI may paraphrase this anonymously in the draft."
    ></textarea>

    <!-- The attestation.
         Uploader consent and subject consent are different questions, and no
         automated check can answer the second one. The person who was in the
         room can. It is required, not optional: without it the photo is
         stored but never usable. -->
    <label
      class="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-line/12 bg-canvas-deep/50 p-3.5"
    >
      <input
        type="checkbox"
        v-model="attested"
        class="mt-0.5 h-5 w-5 shrink-0 rounded border-line/30"
      />
      <span class="text-sm leading-6">
        Everyone visible agreed that these photos may appear publicly and be
        analysed by AI to draft the event story.
        <span class="block text-xs text-ink-soft">
          Please check with them first. If you're not sure, upload it anyway and
          leave this unticked — we just won't publish it.
        </span>
      </span>
    </label>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      multiple
      class="hidden"
      @change="onFilesPicked"
    />

    <button
      type="button"
      class="ps-btn ps-btn-primary mt-4 w-full sm:w-auto"
      :disabled="uploading"
      @click="fileInput?.click()"
    >
      {{ uploading ? `Uploading ${done} of ${total}…` : 'Choose photos' }}
    </button>

    <p v-if="error" class="mt-3 text-sm font-semibold text-coral-deep">{{ error }}</p>

    <!-- Uploader's own photos only. A participant has no reason to browse
         everyone else's uploads; that view belongs to the operator. -->
    <div v-if="photos.length" class="mt-5">
      <p class="ps-eyebrow !text-[0.625rem] mb-2">Your photos ({{ photos.length }})</p>
      <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
        <figure
          v-for="photo in photos"
          :key="photo.photo_id"
          class="relative overflow-hidden rounded-xl border-2 border-line/12 bg-canvas-deep"
        >
          <img
            :src="photo.url"
            alt=""
            loading="lazy"
            class="aspect-square w-full object-cover"
            :class="photo.usable ? '' : 'opacity-40'"
          />
          <span
            v-if="!photo.usable"
            class="absolute inset-x-0 bottom-0 bg-ink/80 px-1.5 py-1 text-[0.625rem] font-bold text-white"
          >
            Not for publishing
          </span>
          <button
            type="button"
            class="absolute right-1 top-1 rounded-full bg-white/90 px-2 py-0.5 text-[0.625rem] font-bold hover:bg-white"
            @click="remove(photo)"
          >
            Remove
          </button>
        </figure>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'

const props = defineProps({
  eventId: { type: [Number, String], required: true },
  // 'beneficiary' | 'volunteer' — decides which API tree to call. The server
  // re-derives the role from the session regardless, so this can't be used
  // to upload as someone else.
  role: { type: String, default: 'beneficiary' },
})

const { showSuccess, showError } = useToast()

const fileInput = ref(null)
const attested = ref(false)
const reflection = ref('')
const photos = ref([])
const uploading = ref(false)
const done = ref(0)
const total = ref(0)
const error = ref('')

const base = () => `/${props.role}/events/${props.eventId}`

async function load() {
  if (!props.eventId) return
  try {
    const res = await apiClient.get(`${base()}/photos`)
    photos.value = res?.photos ?? []
  } catch {
    // A failure here just means the "your photos" strip is empty. Not worth
    // a red banner over the upload button they came here to use.
    photos.value = []
  }
}

async function onFilesPicked(event) {
  const files = Array.from(event.target.files || [])
  if (files.length === 0) return

  uploading.value = true
  error.value = ''
  done.value = 0
  total.value = files.length

  // Sequential rather than Promise.all: these are phone photos on what may
  // be a poor connection, and a partial success with a clear count is
  // friendlier than one opaque failure for the whole batch.
  const failed = []
  for (const file of files) {
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('attested', String(attested.value))
      form.append('caption', reflection.value.trim())
      await apiClient.post(`${base()}/photos`, form)
      done.value += 1
    } catch (e) {
      failed.push(e?.message || file.name)
    }
  }

  uploading.value = false
  event.target.value = ''
  await load()

  if (failed.length === 0) {
    reflection.value = ''
    attested.value = false
    showSuccess(`${done.value} photo${done.value === 1 ? '' : 's'} added. Thank you!`)
  } else if (done.value > 0) {
    error.value = `${done.value} uploaded, ${failed.length} failed. ${failed[0]}`
  } else {
    error.value = failed[0]
  }
}

async function remove(photo) {
  try {
    await apiClient.delete(`/${props.role}/events/photos/${photo.photo_id}`)
    photos.value = photos.value.filter((p) => p.photo_id !== photo.photo_id)
    showSuccess('Photo removed.')
  } catch (e) {
    showError(e?.message || 'Could not remove that photo')
  }
}

watch(() => props.eventId, load, { immediate: true })
</script>
