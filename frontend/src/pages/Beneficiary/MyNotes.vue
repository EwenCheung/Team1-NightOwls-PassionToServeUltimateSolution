<template>
  <Header />
  <section class="mx-auto max-w-[900px] px-4 md:px-6 mt-4 pb-16">
    <div class="mt-8 mb-6">
      <h1 class="text-2xl font-bold text-gray-900">{{ t('myNotes.title') }}</h1>
      <p class="text-sm text-gray-500 mt-1">{{ t('myNotes.subtitle') }}</p>
    </div>

    <div v-if="loading" class="py-12">
      <LoadingScreen />
    </div>

    <div v-else-if="errorMsg" class="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
      {{ errorMsg }}
    </div>

    <div v-else-if="notes.length === 0" class="rounded-xl border bg-white px-5 py-8 text-center text-sm text-gray-500">
      {{ t('myNotes.empty') }}
      <br />
      <RouterLink to="/courses" class="text-purple-600 hover:underline">{{ t('myNotes.browseCourses') }}</RouterLink>
    </div>

    <div v-else class="space-y-4">
      <div v-for="note in notes" :key="note.course_id" class="rounded-xl border bg-white p-5">
        <div class="flex items-center justify-between mb-2">
          <div>
            <p class="text-xs text-gray-400">{{ trackName(note.track) }}</p>
            <h2 class="font-semibold text-gray-900">{{ note.title }}</h2>
          </div>
          <RouterLink :to="`/courses/${note.course_id}`" class="text-xs text-purple-600 hover:underline shrink-0">
            {{ t('myNotes.viewCourse') }}
          </RouterLink>
        </div>
        <p class="text-sm text-gray-700 mt-2">{{ note.content?.overview }}</p>
        <p class="text-xs text-gray-400 mt-2">
          {{ t('myNotes.sectionsTerms', {
            sections: note.content?.sections?.length || 0,
            terms: note.content?.keyTerms?.length || 0,
          }) }}
        </p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { apiClient } from '@/utils/api'
import { trackName } from '@/data/trackMeta'

const { t } = useI18n()

const notes = ref([])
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
})
</script>
