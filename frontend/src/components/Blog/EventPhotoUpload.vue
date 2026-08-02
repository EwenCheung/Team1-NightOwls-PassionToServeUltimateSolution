<template>
  <div class="ps-card p-5">
    <p class="ps-eyebrow">Share photos and your experience</p>
    <p class="mt-1 text-sm leading-6 text-ink-soft">
      Choose photos and tell us what the event meant to you. Your photos and
      experience are submitted together and stay private while an organiser
      reviews them. You can remove your photos at any time.
    </p>
    <p class="mt-1 text-xs font-semibold text-ink-soft">
      Up to 5 photos per event. Large photos are compressed to about 1 MB before upload.
    </p>

    <label class="ps-label mt-4" for="event-photo-reflection">
      Share your event experience <span class="font-normal">(optional)</span>
    </label>
    <textarea
      id="event-photo-reflection"
      v-model="reflection"
      maxlength="500"
      rows="3"
      class="ps-input resize-none"
      placeholder="What happened, how did you feel, and what did the event mean to you? The AI may paraphrase this anonymously in the story."
    ></textarea>

    <!-- One clear confirmation in the form satisfies the uploader's sharing
         choice and the separate subject-attestation record. The backend keeps
         both facts because either one can later make a photo unpublishable. -->
    <label
      class="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-line/12 bg-canvas-deep/50 p-3.5"
    >
      <input
        type="checkbox"
        v-model="attested"
        class="mt-0.5 h-5 w-5 shrink-0 rounded border-line/30"
      />
      <span class="text-sm leading-6">
        I have permission to share these photos, and everyone visible agreed
        that they may appear publicly and be analysed by AI to draft the event
        story.
        <span class="block text-xs text-ink-soft">
          If you are not sure, leave this unticked. You can still submit the
          photos, but the organiser will not be able to publish them.
        </span>
      </span>
    </label>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      multiple
      class="hidden"
      @change="selectFiles"
    />

    <div class="mt-4 flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        class="ps-btn ps-btn-ghost w-full sm:w-auto"
        :disabled="uploading || photos.length >= MAX_PHOTOS"
        @click="fileInput?.click()"
      >
        {{ photos.length >= MAX_PHOTOS ? '5-photo limit reached' : selectedFiles.length ? 'Change selected photos' : 'Choose photos' }}
      </button>

      <button
        type="button"
        class="ps-btn ps-btn-primary w-full sm:w-auto"
        :disabled="uploading || selectedFiles.length === 0"
        @click="submitPhotos"
      >
        {{ uploading
          ? `Uploading ${done} of ${total}…`
          : selectedFiles.length
            ? `Submit ${selectedFiles.length} photo${selectedFiles.length === 1 ? '' : 's'} & experience`
            : 'Submit photos & experience' }}
      </button>
    </div>

    <div v-if="selectedFiles.length" class="mt-3 rounded-xl bg-canvas-deep/60 px-3 py-2.5">
      <p class="text-sm font-semibold text-ink">
        {{ selectedFiles.length }} photo{{ selectedFiles.length === 1 ? '' : 's' }} ready to submit
      </p>
      <p class="mt-0.5 truncate text-xs text-ink-soft">
        {{ selectedFiles.map((file) => file.name).join(', ') }}
      </p>
    </div>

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
            {{ unavailableReason(photo) }}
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
const selectedFiles = ref([])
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

function selectFiles(event) {
  const picked = Array.from(event.target.files || [])
  if (picked.length === 0) return

  const remaining = Math.max(0, MAX_PHOTOS - photos.value.length)
  if (remaining === 0) {
    error.value = 'You can add up to 5 photos for each event.'
    event.target.value = ''
    return
  }
  selectedFiles.value = picked.slice(0, remaining)
  error.value = picked.length > remaining
    ? `Only ${remaining} more photo${remaining === 1 ? '' : 's'} can be added.`
    : ''
  event.target.value = ''
}

async function submitPhotos() {
  if (uploading.value || selectedFiles.value.length === 0) return

  uploading.value = true
  error.value = ''
  done.value = 0
  const files = [...selectedFiles.value]
  total.value = files.length

  // Checking the visible permission statement is also an explicit change to
  // the uploader's per-event sharing choice. This prevents the confusing
  // state where the form says permission was confirmed but the new photo is
  // immediately labelled unpublishable because consent was declined at join.
  if (attested.value) {
    try {
      await apiClient.patch(`${base()}/photo-consent`, { consent: true })
    } catch (e) {
      uploading.value = false
      error.value = e?.message || 'Could not save the photo permission choice.'
      return
    }
  }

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
      failed.push({ file, message: e?.message || file.name })
    }
  }

  uploading.value = false
  selectedFiles.value = failed.map(({ file }) => file)
  await load()

  if (failed.length === 0) {
    reflection.value = ''
    attested.value = false
    showSuccess(`Your ${done.value} photo${done.value === 1 ? '' : 's'} and experience were submitted. Thank you!`)
  } else if (done.value > 0) {
    error.value = `${done.value} uploaded, ${failed.length} failed. ${failed[0].message}`
  } else {
    error.value = failed[0].message
  }
}

function unavailableReason(photo) {
  if (!photo.consent_ok) return 'Sharing permission needed'
  if (!photo.subject_consent_attested) return "People's permission needed"
  if (photo.excluded_by_operator) return 'Not selected by organiser'
  return 'Not for publishing'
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
