<template>
  <div class="min-h-screen bg-canvas">
    <PublicNav />

    <main class="mx-auto w-full max-w-3xl px-4 py-10 md:px-6">
      <StateBlock v-if="loading" variant="loading" title="Loading story" />

      <StateBlock
        v-else-if="notFound"
        variant="empty"
        title="This story isn't available"
        description="It may have been taken down, or the link may be wrong."
      />

      <StateBlock
        v-else-if="error"
        variant="error"
        title="We couldn't load this story"
        :description="error"
      />

      <article v-else-if="post">
        <RouterLink to="/blog" class="ps-eyebrow hover:text-brand">← All stories</RouterLink>

        <h1 class="ps-display mt-3 text-3xl md:text-4xl">{{ post.title }}</h1>

        <p class="mt-3 text-sm text-ink-soft">
          {{ formatDate(post.start_ts) }}
          <template v-if="post.location"> · {{ post.location }}</template>
        </p>

        <img
          v-if="heroUrl"
          :src="heroUrl"
          alt=""
          class="mt-6 aspect-[16/9] w-full rounded-3xl border-2 border-line/12 object-cover"
        />

        <p v-if="post.intro" class="mt-7 text-lg leading-8 text-ink">{{ post.intro }}</p>

        <section v-for="(section, i) in post.body" :key="i" class="mt-8">
          <h2 v-if="section.heading" class="ps-display text-xl">{{ section.heading }}</h2>
          <p
            v-for="(para, j) in section.paragraphs"
            :key="j"
            class="mt-3 leading-8 text-ink-soft"
          >
            {{ para }}
          </p>
        </section>

        <!-- Gallery skips the hero so it isn't shown twice. -->
        <div v-if="galleryPhotos.length" class="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <figure
            v-for="photo in galleryPhotos"
            :key="photo.photo_id"
            class="overflow-hidden rounded-2xl border-2 border-line/12 bg-canvas-deep"
          >
            <img
              :src="photo.url"
              :alt="photo.caption || ''"
              loading="lazy"
              class="aspect-square w-full object-cover"
            />
          </figure>
        </div>

        <p v-if="post.closing" class="mt-10 text-lg leading-8 text-ink">{{ post.closing }}</p>

        <!-- Provenance, stated plainly rather than buried. A reader is
             entitled to know a machine drafted what they're reading. -->
        <p class="mt-10 border-t-2 border-line/12 pt-5 text-xs text-ink-soft">
          <template v-if="post.ai_generated && post.edited_by_operator">
            This recap was drafted with AI from photos taken at the event, then
            reviewed and edited by our team before publishing.
          </template>
          <template v-else-if="post.ai_generated">
            This recap was drafted with AI from photos taken at the event and
            reviewed by our team before publishing.
          </template>
          <template v-else-if="post.ai_model === 'demo-fallback'">
            This MVP recap was created from the event details using a demo template.
          </template>
          <template v-else>Written by our team.</template>
        </p>
      </article>
    </main>

    <PublicFooter />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { apiClient } from '@/utils/api'
import StateBlock from '@/components/StateBlock.vue'
import PublicNav from '@/components/Public/PublicNav.vue'
import PublicFooter from '@/components/Public/PublicFooter.vue'
import { formatDate } from '@/utils/publicFormat'

const route = useRoute()
const post = ref(null)
const loading = ref(true)
const error = ref('')
const notFound = ref(false)

// `notFound` covers an unpublished post and a nonexistent id alike: the
// backend returns 404 for both, so probing ids can't confirm anything.
//
// Kept as a script comment rather than a template one on purpose — template
// comments are emitted into the rendered HTML in dev builds, and a comment
// explaining what a 404 conceals rather defeats the point of concealing it.
const heroUrl = computed(() => post.value?.photos?.[0]?.url || '')
const galleryPhotos = computed(() => (post.value?.photos ?? []).slice(1))

function normaliseBody(body) {
  let parsed = body
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      parsed = []
    }
  }
  return (Array.isArray(parsed) ? parsed : []).map((section) => ({
    heading: section?.heading ?? '',
    paragraphs: Array.isArray(section?.paragraphs)
      ? section.paragraphs
      : section?.content
        ? [String(section.content)]
        : [],
  }))
}

async function load() {
  loading.value = true
  error.value = ''
  notFound.value = false
  try {
    const res = await apiClient.get(`/public/blogs/${route.params.id}`)
    const blog = res?.blog ?? null
    post.value = blog ? { ...blog, body: normaliseBody(blog.body) } : null
    if (!post.value) notFound.value = true
  } catch (e) {
    if (/404|not found/i.test(e?.message || '')) notFound.value = true
    else error.value = e?.message || 'Something went wrong'
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, load, { immediate: true })
</script>
