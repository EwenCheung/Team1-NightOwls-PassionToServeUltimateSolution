<template>
  <Header />
  <section class="mx-auto max-w-[1000px] px-4 md:px-6 mt-4">
    <PageTabs :tabs="learnTabs" class="mt-6" />

    <div class="mb-6">
      <h1 class="text-3xl font-bold text-gray-900">{{ t('courses.title') }}</h1>
      <p class="text-base text-gray-600 mt-1.5">{{ t('courses.subtitle') }}</p>
    </div>

    <div v-if="loading" class="py-12">
      <LoadingScreen />
    </div>

    <div v-else-if="errorMsg" class="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
      {{ errorMsg }}
    </div>

    <template v-else>
      <!-- What's next -->
      <div
        v-if="nextUp"
        class="mb-8 rounded-xl border border-purple-200 bg-purple-50 px-5 py-4 flex items-center justify-between gap-4"
      >
        <div>
          <p class="text-sm font-medium text-purple-600 uppercase tracking-wide">{{ t('courses.whatsNext') }}</p>
          <p class="text-lg font-semibold text-gray-900 mt-0.5">{{ nextUp.title }}</p>
          <p class="text-sm text-gray-500">{{ trackName(nextUp.track) }}</p>
        </div>
        <RouterLink
          :to="`/courses/${nextUp.course_id}`"
          class="shrink-0 inline-flex items-center justify-center min-h-[48px] rounded-lg bg-purple-600 text-white text-base font-medium px-5 hover:bg-purple-700"
        >
          {{ t('courses.start') }}
        </RouterLink>
      </div>
      <div
        v-else
        class="mb-8 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-base text-green-800"
      >
        {{ t('courses.allCaughtUp') }}
      </div>

      <!-- Tracks -->
      <div class="space-y-10 pb-16">
        <div v-for="track in tracks" :key="track.track">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-xl font-semibold text-gray-900">{{ trackName(track.track) }}</h2>
            <span
              v-if="isTrackComplete(track)"
              class="inline-flex items-center gap-1 text-sm font-medium px-2.5 py-1 rounded-full bg-amber-100 text-amber-800"
            >
              🏆 {{ t('courses.trackComplete') }}
            </span>
          </div>
          <p class="text-base text-gray-600 mb-4">{{ trackDescription(track.track) }}</p>

          <div class="grid gap-4 auto-rows-fr [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
            <div
              v-for="course in track.courses"
              :key="course.course_id"
              class="rounded-xl border bg-white p-4 h-full flex flex-col justify-between"
              :class="course.status === 'locked' ? 'opacity-60' : 'hover:shadow-md transition-shadow'"
            >
              <div>
                <div class="flex items-center justify-between mb-2">
                  <span class="text-sm font-medium px-2.5 py-1 rounded-full" :class="badgeClass(course.status)">
                    {{ badgeLabel(course.status) }}
                  </span>
                  <svg v-if="course.status === 'locked'" class="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="4" y="10" width="16" height="10" rx="2" />
                    <path d="M8 10V7a4 4 0 018 0v3" />
                  </svg>
                </div>
                <h3 class="font-semibold text-gray-900 text-base">{{ course.title }}</h3>
                <p class="text-sm text-gray-600 mt-1">{{ course.description }}</p>
                <p v-if="course.status === 'locked'" class="text-sm text-gray-400 mt-2 italic">
                  {{ t('courses.lockedHint') }}
                </p>
              </div>

              <RouterLink
                v-if="course.status !== 'locked'"
                :to="`/courses/${course.course_id}`"
                class="mt-4 inline-flex items-center justify-center min-h-[48px] rounded-lg text-base font-medium px-4"
                :class="course.status === 'completed'
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-purple-600 text-white hover:bg-purple-700'"
              >
                {{ course.status === 'completed' ? t('courses.review') : t('courses.start') }}
              </RouterLink>
              <button v-else disabled class="mt-4 min-h-[48px] rounded-lg bg-gray-100 text-gray-400 text-base font-medium px-4 cursor-not-allowed">
                {{ t('courses.statusLocked') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import PageTabs from '@/components/PageTabs.vue'
import { apiClient } from '@/utils/api'
import { trackName, trackDescription } from '@/data/trackMeta'

const { t } = useI18n()

const learnTabs = computed(() => [
  { label: t('tabs.allCourses'), href: '/courses' },
  { label: t('tabs.myNotes'), href: '/notes' },
])

const tracks = ref([])
const loading = ref(true)
const errorMsg = ref('')

onMounted(async () => {
  try {
    const res = await apiClient.get('/beneficiary/courses')
    tracks.value = res.tracks || []
  } catch (e) {
    // Keep the raw error visible alongside the friendly message — a bare
    // translated string makes this page impossible to debug.
    console.error('Failed to load courses:', e)
    errorMsg.value = `${t('courses.failedToLoad')} — ${e?.message || e}`
  } finally {
    loading.value = false
  }
})

const nextUp = computed(() => {
  for (const track of tracks.value) {
    const found = track.courses.find((c) => c.status === 'available')
    if (found) return found
  }
  return null
})

function badgeLabel(status) {
  if (status === 'completed') return t('courses.statusCompleted')
  if (status === 'locked') return t('courses.statusLocked')
  return t('courses.statusAvailable')
}

function badgeClass(status) {
  if (status === 'completed') return 'bg-green-100 text-green-800'
  if (status === 'locked') return 'bg-gray-100 text-gray-500'
  return 'bg-purple-100 text-purple-700'
}

function isTrackComplete(track) {
  return track.courses.length > 0 && track.courses.every((c) => c.status === 'completed')
}
</script>
