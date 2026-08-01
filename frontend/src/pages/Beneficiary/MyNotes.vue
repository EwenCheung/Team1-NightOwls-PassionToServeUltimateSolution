<template>
  <Header />
  <section class="mx-auto max-w-[900px] px-4 md:px-6 mt-4 pb-16">
    <PageTabs :tabs="learnTabs" class="mt-6" />

    <PageHero
      eyebrow="Learn"
      :title="t('myNotes.title')"
      :lede="t('myNotes.subtitle')"
      accent="sun"
    />

    <div v-if="loading" class="py-12">
      <LoadingScreen />
    </div>

    <StateBlock v-else-if="errorMsg" variant="error" title="We couldn't load your notes" :description="errorMsg" />

    <StateBlock v-else-if="notes.length === 0" :title="t('myNotes.empty')"
      description="Notes are written for you as you work through a course — start one and they'll collect here.">
      <RouterLink to="/courses" class="ps-btn ps-btn-primary">{{ t('myNotes.browseCourses') }}</RouterLink>
    </StateBlock>

    <div v-else class="space-y-4">
      <div v-for="note in notes" :key="note.course_id" class="ps-card ps-hover-lift p-5">
        <div class="flex items-center justify-between gap-3 mb-2">
          <div>
            <p class="ps-eyebrow text-teal-deep">{{ trackName(note.track) }}</p>
            <h2 class="ps-display mt-1 text-xl">{{ note.title }}</h2>
          </div>
          <RouterLink :to="`/courses/${note.course_id}`" class="ps-btn ps-btn-ghost shrink-0">
            {{ t('myNotes.viewCourse') }}
          </RouterLink>
        </div>
        <p class="text-base text-ink-soft mt-2 leading-relaxed">{{ note.content?.overview }}</p>
        <p class="text-sm text-ink-soft mt-2">
          {{ t('myNotes.sectionsTerms', {
            sections: note.content?.sections?.length || 0,
            terms: note.content?.keyTerms?.length || 0,
          }) }}
        </p>

        <!-- The learner's own writing, if they added any for this course -->
        <div v-if="personalByCourse[note.course_id]" class="mt-3 rounded-lg bg-brand-tint border border-brand/20 p-3">
          <p class="text-sm font-medium text-brand-deep mb-1">{{ t('courseDetail.myNote') }}</p>
          <p class="text-base text-brand-deep whitespace-pre-line leading-relaxed">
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
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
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
