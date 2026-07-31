<template>
  <Header />
  <section class="mx-auto max-w-[900px] px-4 md:px-6 mt-4 pb-16">
    <PageTabs :tabs="learnTabs" class="mt-6" />

    <div class="mb-6">
      <h1 class="text-3xl font-bold text-gray-900">{{ t('myNotes.title') }}</h1>
      <p class="text-base text-gray-600 mt-1.5">{{ t('myNotes.subtitle') }}</p>
    </div>

    <div v-if="loading" class="py-12">
      <LoadingScreen />
    </div>

    <div v-else-if="errorMsg" class="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-base text-red-700">
      {{ errorMsg }}
    </div>

    <div v-else-if="notes.length === 0" class="rounded-xl border bg-white px-5 py-8 text-center text-base text-gray-500">
      {{ t('myNotes.empty') }}
      <br />
      <RouterLink to="/courses" class="inline-flex items-center min-h-[48px] text-purple-600 hover:underline">{{ t('myNotes.browseCourses') }}</RouterLink>
    </div>

    <div v-else class="space-y-4">
      <div v-for="note in notes" :key="note.course_id" class="rounded-xl border bg-white p-5">
        <div class="flex items-center justify-between gap-3 mb-2">
          <div>
            <p class="text-sm text-gray-400">{{ trackName(note.track) }}</p>
            <h2 class="text-lg font-semibold text-gray-900">{{ note.title }}</h2>
          </div>
          <RouterLink :to="`/courses/${note.course_id}`" class="inline-flex items-center min-h-[48px] px-2 text-base text-purple-600 hover:underline shrink-0">
            {{ t('myNotes.viewCourse') }}
          </RouterLink>
        </div>
        <p class="text-base text-gray-700 mt-2 leading-relaxed">{{ note.content?.overview }}</p>
        <p class="text-sm text-gray-400 mt-2">
          {{ t('myNotes.sectionsTerms', {
            sections: note.content?.sections?.length || 0,
            terms: note.content?.keyTerms?.length || 0,
          }) }}
        </p>

        <!-- The learner's own writing, if they added any for this course -->
        <div v-if="personalByCourse[note.course_id]" class="mt-3 rounded-lg bg-purple-50 border border-purple-200 p-3">
          <p class="text-sm font-medium text-purple-700 mb-1">{{ t('courseDetail.myNote') }}</p>
          <p class="text-base text-purple-900 whitespace-pre-line leading-relaxed">
            {{ personalByCourse[note.course_id] }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import PageTabs from '@/components/PageTabs.vue'
import { apiClient } from '@/utils/api'
import { trackName } from '@/data/trackMeta'

const { t } = useI18n()

const learnTabs = computed(() => [
  { label: t('tabs.allCourses'), href: '/courses' },
  { label: t('tabs.myNotes'), href: '/notes' },
])

const notes = ref([])
const personalByCourse = ref({})
const loading = ref(true)
const errorMsg = ref('')

onMounted(async () => {
  try {
    const res = await apiClient.get('/beneficiary/courses/notes')
    notes.value = res.notes || []
  } catch (e) {
    errorMsg.value = t('myNotes.failedToLoad')
  } finally {
    loading.value = false
  }

  // Personal notes are supplementary — a failure here shouldn't blank the
  // page, so it's fetched separately and swallowed on error.
  try {
    const res = await apiClient.get('/beneficiary/courses/my-notes')
    const map = {}
    for (const n of res.notes || []) map[n.course_id] = n.content
    personalByCourse.value = map
  } catch (e) {
    console.warn('Failed to load personal notes:', e)
  }
})
</script>
