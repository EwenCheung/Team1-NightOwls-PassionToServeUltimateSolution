<template>
  <!-- No app Header here, deliberately. A logged-out reader must not be
       shown beneficiary/operator navigation they can't use and shouldn't
       see. This page has its own minimal chrome. -->
  <div class="min-h-screen bg-canvas">
    <PublicNav />

    <main class="mx-auto w-full max-w-6xl px-4 py-10 md:px-6">
      <PageHero
        eyebrow="Passion to Serve"
        title="Stories from"
        highlight="our events"
        lede="What we've been up to, in the words of the people who were there."
        accent="lime"
      />

      <StateBlock v-if="loading" variant="loading" title="Loading stories" />

      <StateBlock
        v-else-if="error"
        variant="error"
        title="We couldn't load the stories"
        :description="error"
      />

      <StateBlock
        v-else-if="posts.length === 0"
        variant="empty"
        title="No stories published yet"
        description="Check back after our next event."
      />

      <div v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 auto-rows-fr">
        <RouterLink
          v-for="post in posts"
          :key="post.blog_id"
          :to="`/blog/${post.blog_id}`"
          class="ps-card ps-hover-lift flex flex-col overflow-hidden !p-0"
        >
          <div class="aspect-[16/10] w-full overflow-hidden bg-canvas-deep">
            <img
              v-if="post.hero_url"
              :src="post.hero_url"
              alt=""
              loading="lazy"
              class="h-full w-full object-cover"
            />
            <div v-else class="grid h-full w-full place-items-center text-xs text-ink-soft">
              Passion to Serve
            </div>
          </div>

          <div class="flex flex-1 flex-col p-5">
            <p class="ps-eyebrow !text-[0.625rem]">{{ formatDate(post.start_ts) }}</p>
            <h2 class="ps-display mt-1 text-xl">{{ post.title }}</h2>
            <p class="mt-2 line-clamp-3 text-sm leading-6 text-ink-soft">{{ post.intro }}</p>
            <p class="mt-auto pt-4 text-sm font-bold text-brand">Read the story →</p>
          </div>
        </RouterLink>
      </div>

      <nav v-if="totalPages > 1" class="mt-10 flex flex-wrap items-center justify-center gap-2">
        <button class="ps-btn ps-btn-ghost" :disabled="page === 1" @click="page--">Prev</button>
        <span class="ps-eyebrow">Page {{ page }} of {{ totalPages }}</span>
        <button class="ps-btn ps-btn-ghost" :disabled="page === totalPages" @click="page++">Next</button>
      </nav>
    </main>

    <PublicFooter />
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { apiClient } from '@/utils/api'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import PublicNav from '@/components/Public/PublicNav.vue'
import PublicFooter from '@/components/Public/PublicFooter.vue'
import { formatDate } from '@/utils/publicFormat'

const posts = ref([])
const loading = ref(true)
const error = ref('')
const page = ref(1)
const totalPages = ref(1)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await apiClient.get(`/public/blogs?page=${page.value}&numPerPage=9`)
    posts.value = res?.data ?? []
    totalPages.value = Math.max(Number(res?.totalPages) || 1, 1)
  } catch (e) {
    error.value = e?.message || 'Something went wrong'
  } finally {
    loading.value = false
  }
}

onMounted(load)
watch(page, () => {
  load()
  window.scrollTo(0, 0)
})
</script>
