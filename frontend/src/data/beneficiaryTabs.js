import { computed } from 'vue'
import { i18n } from '@/i18n'

// The Learn tab strip, shared by Courses, My notes and Achievements.
//
// It was previously declared verbatim in two pages, which is fine at two and
// starts drifting at three — the "Achievements" tab would have had to be added
// in three places and would eventually be missing from one of them.
//
// Reads i18n.global.t rather than useI18n() so this can live at module scope,
// matching how data/trackMeta.js already does it. The computed keeps it
// reactive to a language switch.
export const learnTabs = computed(() => [
  { label: i18n.global.t('tabs.allCourses'), href: '/courses' },
  { label: i18n.global.t('tabs.myNotes'), href: '/notes' },
  { label: i18n.global.t('tabs.achievements'), href: '/achievements' },
])
