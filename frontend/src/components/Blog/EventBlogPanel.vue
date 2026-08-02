<template>
  <div>
    <!-- ── Photos ────────────────────────────────────────────────────── -->
    <section class="mb-8">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <p class="ps-eyebrow">Event photos</p>
          <p class="text-sm text-ink-soft mt-1">
            Only photos from people who agreed to appear publicly can be used.
          </p>
        </div>
        <span v-if="photos.length" class="ps-eyebrow !text-[0.625rem]">
          {{ usablePhotos.length }} of {{ photos.length }} usable
        </span>
      </div>

      <StateBlock
        v-if="loadingPhotos"
        variant="loading"
        title="Loading photos"
      />
      <StateBlock
        v-else-if="photos.length === 0"
        variant="empty"
        title="No photos uploaded for this event yet"
        description="Once volunteers and participants upload their photos, you can generate a recap from them."
      />

      <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <figure
          v-for="photo in photos"
          :key="photo.photo_id"
          class="relative overflow-hidden rounded-2xl border-2 border-line/12 bg-canvas-deep"
        >
          <img
            :src="photo.url"
            :alt="photo.caption || 'Event photo'"
            loading="lazy"
            class="aspect-[4/3] w-full object-cover transition"
            :class="photo.usable ? '' : 'opacity-35 grayscale'"
          />

          <!-- Why a photo can't be used is stated, not just implied by
               dimming it. An operator who can't tell the difference between
               'no consent' and 'I excluded this' can't act on either. -->
          <figcaption
            v-if="!photo.consent_ok"
            class="absolute inset-x-0 bottom-0 bg-ink/80 px-2 py-1.5 text-[0.6875rem] font-bold text-white"
          >
            No photo consent
          </figcaption>
          <figcaption
            v-else-if="!photo.subject_consent_attested"
            class="absolute inset-x-0 bottom-0 bg-ink/80 px-2 py-1.5 text-[0.6875rem] font-bold text-white"
          >
            People in photo not confirmed
          </figcaption>
          <figcaption
            v-else-if="photo.excluded_by_operator"
            class="absolute inset-x-0 bottom-0 bg-sun-deep/90 px-2 py-1.5 text-[0.6875rem] font-bold text-white"
          >
            You removed this
          </figcaption>

          <button
            v-if="photo.consent_ok && photo.subject_consent_attested"
            type="button"
            @click="toggleExclude(photo)"
            class="absolute right-1.5 top-1.5 rounded-full border-2 border-line/20 bg-white/90 px-2 py-1 text-[0.6875rem] font-bold hover:bg-white"
          >
            {{ photo.excluded_by_operator ? 'Use' : 'Remove' }}
          </button>
        </figure>
      </div>
    </section>

    <!-- ── Compile and publish ───────────────────────────────────────── -->
    <section>
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <p class="ps-eyebrow">Recap post</p>
        <button
          type="button"
          class="ps-btn ps-btn-lime disabled:!bg-canvas-deep"
          :disabled="!canGenerate"
          @click="generate"
        >
          {{ generating ? 'Compiling…' : blog ? '✨ Recompile blog' : '✨ Compile to blog' }}
        </button>
      </div>

      <p v-if="!canGenerate && !generating" class="mb-3 text-sm text-ink-soft">
        {{ generateBlockedReason }}
      </p>

      <StateBlock
        v-if="generating"
        variant="loading"
        title="Reading the photos and publishing the blog"
        description="This takes a few seconds. The post will appear on the public blog page."
      />
      <StateBlock
        v-else-if="error"
        variant="error"
        title="Couldn't compile the blog"
        :description="error"
      />

      <StateBlock
        v-else-if="!blog"
        variant="empty"
        title="No blog compiled yet"
        description="Compile the approved event photos into a public blog post."
      />

      <div v-else class="ps-card p-5">
        <!-- Provenance banner. CLAUDE.md requires AI-generated content to be
             visibly labelled; it switches once a human has edited it, so the
             label never overstates how much of this is machine-written. -->
        <div
          class="mb-5 flex flex-wrap items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm"
          :class="blog.status === 'published'
            ? 'bg-lime-tint text-lime-deep'
            : 'bg-brand-tint text-brand'"
        >
          <strong>
            <template v-if="blog.status === 'published' && blog.ai_model === 'demo-fallback'">
              Published with demo fallback
            </template>
            <template v-else-if="blog.status === 'published'">Published</template>
            <template v-else-if="blog.edited_by_operator">AI-generated draft, edited by you</template>
            <template v-else>AI-generated draft</template>
          </strong>
          <span v-if="blog.ai_model === 'demo-fallback'">
            — AI was unavailable, so this text uses event details only.
          </span>
          <a
            v-if="blog.status === 'published'"
            :href="publicUrl"
            target="_blank"
            rel="noopener"
            class="underline underline-offset-2"
          >View public page</a>
        </div>

        <label class="ps-label">Headline</label>
        <input v-model="draft.title" type="text" maxlength="120" class="ps-input mb-4" />

        <label class="ps-label">Opening</label>
        <textarea v-model="draft.intro" rows="3" class="ps-input mb-4 resize-none"></textarea>

        <div v-for="(section, i) in draft.body" :key="i" class="mb-4">
          <label class="ps-label">Section {{ i + 1 }}</label>
          <input
            v-model="section.heading"
            type="text"
            placeholder="Section heading"
            class="ps-input mb-2"
          />
          <textarea
            :value="section.paragraphs.join('\n\n')"
            @input="setParagraphs(i, $event.target.value)"
            rows="4"
            class="ps-input resize-none"
          ></textarea>
        </div>

        <label class="ps-label">Closing</label>
        <textarea v-model="draft.closing" rows="3" class="ps-input mb-5 resize-none"></textarea>

        <div class="flex flex-wrap gap-3">
          <button type="button" class="ps-btn ps-btn-ghost" :disabled="saving" @click="save">
            {{ saving ? 'Saving…' : 'Save changes' }}
          </button>

          <button
            v-if="blog.status === 'published'"
            type="button"
            class="ps-btn ps-btn-ghost"
            :disabled="publishing"
            @click="unpublish"
          >
            {{ publishing ? 'Removing…' : 'Unpublish' }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'
import StateBlock from '@/components/StateBlock.vue'

const props = defineProps({
  eventId: { type: [Number, String], default: null },
})

const router = useRouter()
const { showSuccess, showError } = useToast()

const photos = ref([])
const loadingPhotos = ref(false)
const blog = ref(null)
const draft = ref({ title: '', intro: '', body: [], closing: '' })
const generating = ref(false)
const saving = ref(false)
const publishing = ref(false)
const error = ref('')

const usablePhotos = computed(() => photos.value.filter((p) => p.usable))

const canGenerate = computed(
  () => !generating.value && usablePhotos.value.length > 0
)

// Says why the button is off rather than just grey. Each case has a
// different fix, and the operator can't guess which one applies.
const generateBlockedReason = computed(() => {
  if (photos.value.length === 0) return ''
  if (usablePhotos.value.length === 0) {
    return 'None of the uploaded photos can be published, so there is nothing to write from.'
  }
  return ''
})

const publicUrl = computed(() =>
  blog.value ? `${window.location.origin}/blog/${blog.value.blog_id}` : '#'
)

function syncDraft() {
  let body = blog.value?.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      body = []
    }
  }
  const sections = Array.isArray(body) ? body : []
  draft.value = {
    title: blog.value?.title ?? '',
    intro: blog.value?.intro ?? '',
    // Older seeded posts used { heading, content }; current AI output uses
    // { heading, paragraphs }. Normalise both so the MVP editor never crashes
    // on demo data created before this component.
    body: sections.map((section) => ({
      heading: section?.heading ?? '',
      paragraphs: Array.isArray(section?.paragraphs)
        ? [...section.paragraphs]
        : section?.content
          ? [String(section.content)]
          : [],
    })),
    closing: blog.value?.closing ?? '',
  }
}

// One textarea per section, blank line between paragraphs. Editing prose in
// a JSON array of strings would be miserable, so it's flattened for editing
// and split back on the way out.
function setParagraphs(index, value) {
  draft.value.body[index].paragraphs = value
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}

async function load() {
  if (!props.eventId) return
  loadingPhotos.value = true
  error.value = ''
  try {
    const [photoRes, blogRes] = await Promise.all([
      apiClient.get(`/operator/events/${props.eventId}/photos`),
      apiClient.get(`/operator/events/${props.eventId}/blog`),
    ])
    photos.value = photoRes?.photos ?? []
    blog.value = blogRes?.blog ?? null
    syncDraft()
  } catch (e) {
    error.value = e?.message || 'Failed to load event photos'
  } finally {
    loadingPhotos.value = false
  }
}

async function generate() {
  const action = blog.value?.status === 'published' ? 'replace the current public blog' : 'publish a new blog'
  const confirmed = window.confirm(
    `Compile the approved photos and ${action}? The result will be visible on the public blog page.`
  )
  if (!confirmed) return

  generating.value = true
  error.value = ''
  try {
    const res = await apiClient.post(`/operator/events/${props.eventId}/blog/generate`, {})
    blog.value = res?.blog ?? null
    syncDraft()
    showSuccess('Blog compiled and published.')
    if (blog.value?.blog_id) {
      await router.push(`/blog/${blog.value.blog_id}`)
    }
  } catch (e) {
    error.value = e?.message || 'Compilation failed'
  } finally {
    generating.value = false
  }
}

async function save() {
  saving.value = true
  try {
    const res = await apiClient.patch(`/operator/blogs/${blog.value.blog_id}`, {
      title: draft.value.title,
      intro: draft.value.intro,
      body: draft.value.body,
      closing: draft.value.closing,
    })
    blog.value = res?.blog ?? blog.value
    showSuccess('Saved.')
  } catch (e) {
    showError(e?.message || 'Could not save')
  } finally {
    saving.value = false
  }
}

async function unpublish() {
  publishing.value = true
  try {
    const res = await apiClient.patch(`/operator/blogs/${blog.value.blog_id}/unpublish`)
    blog.value = res?.blog ?? blog.value
    showSuccess('Removed from the public page.')
  } catch (e) {
    showError(e?.message || 'Could not unpublish')
  } finally {
    publishing.value = false
  }
}

async function toggleExclude(photo) {
  const next = !photo.excluded_by_operator
  try {
    await apiClient.patch(`/operator/photos/${photo.photo_id}/exclude`, { excluded: next })
    photo.excluded_by_operator = next
    photo.usable = photo.consent_ok && photo.subject_consent_attested && !next
  } catch (e) {
    showError(e?.message || 'Could not update that photo')
  }
}

watch(() => props.eventId, load, { immediate: true })
</script>
