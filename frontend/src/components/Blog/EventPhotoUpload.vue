<template>
  <div class="ps-card p-5">
    <p class="ps-eyebrow">Share your photos</p>
    <p class="mt-1 text-sm leading-6 text-ink-soft">
      Add photos from this event. Uploads stay private while an organiser
      reviews them. You can remove yours at any time.
    </p>
    <p class="mt-1 text-xs font-semibold text-ink-soft">
      Up to 5 photos per event. Large photos are compressed to about 1 MB before upload.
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
      :disabled="uploading || photos.length >= MAX_PHOTOS"
      @click="fileInput?.click()"
    >
      {{ uploading ? `Uploading ${done} of ${total}…` : photos.length >= MAX_PHOTOS ? '5-photo limit reached' : 'Choose photos' }}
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

const MAX_PHOTOS = 5
const MAX_UPLOAD_BYTES = 1024 * 1024
const MAX_SOURCE_BYTES = 20 * 1024 * 1024
const MAX_IMAGE_DIMENSION = 1600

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
  const picked = Array.from(event.target.files || [])
  if (picked.length === 0) return

  const remaining = Math.max(0, MAX_PHOTOS - photos.value.length)
  if (remaining === 0) {
    error.value = 'You can add up to 5 photos for each event.'
    event.target.value = ''
    return
  }
  const files = picked.slice(0, remaining)
  const selectionWarning = picked.length > remaining
    ? `Only ${remaining} more photo${remaining === 1 ? '' : 's'} can be added.`
    : ''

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
      const prepared = await optimisePhoto(file)
      const form = new FormData()
      form.append('file', prepared)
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
    if (selectionWarning) error.value = selectionWarning
  } else if (done.value > 0) {
    error.value = `${done.value} uploaded, ${failed.length} failed. ${failed[0]}`
  } else {
    error.value = failed[0]
  }
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`${file.name} could not be read as an image.`))
    }
    image.src = url
  })
}

const canvasBlob = (canvas, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('Photo compression failed.')),
      'image/jpeg',
      quality
    )
  })

async function optimisePhoto(file) {
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error(`${file.name} is larger than 20 MB. Please choose a smaller photo.`)
  }
  if (file.size <= MAX_UPLOAD_BYTES) return file

  const image = await loadImage(file)
  let scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    for (const quality of [0.8, 0.68, 0.56]) {
      const blob = await canvasBlob(canvas, quality)
      if (blob.size <= MAX_UPLOAD_BYTES) {
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'event-photo'
        return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
      }
    }
    scale *= 0.75
  }

  throw new Error(`${file.name} could not be compressed below 1 MB.`)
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
