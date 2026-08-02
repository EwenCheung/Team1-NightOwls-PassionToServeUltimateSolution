import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { isProfileComplete } from '@/composables/useProfileCompletion'
import { apiClient } from '@/utils/api'

import Login from '@/pages/Login.vue'
import PersonalCalendar from '@/pages/Beneficiary/PersonalCalendar.vue'
import Home from '@/pages/Beneficiary/Home.vue'
import EventCalendar from '@/pages/Beneficiary/EventCalendar.vue'
import Profile from '@/pages/Beneficiary/Profile.vue'
import Announcement from '@/pages/Beneficiary/Announcement.vue'
import Courses from '@/pages/Beneficiary/Courses.vue'
import CourseDetail from '@/pages/Beneficiary/CourseDetail.vue'
import MyNotes from '@/pages/Beneficiary/MyNotes.vue'
import Achievements from '@/pages/Beneficiary/Achievements.vue'
import Dashboard from '@/pages/Operator/Dashboard.vue'
import Operators from '@/pages/Operator/Operators.vue'
import OperatorAnnouncement from '@/pages/Operator/Announcements.vue'
import OperatorAttendance from '@/pages/Operator/AttendanceTaking.vue'
import OperatorEvents from '@/pages/Operator/Events.vue'
import ViewResponse from '@/pages/Operator/ViewResponse.vue'
import OperatorCalendar from '@/pages/Operator/Calendar.vue'
import OperatorAiSettings from '@/pages/Operator/AiSettings.vue'
import OperatorAiTeaching from '@/pages/Operator/AiTeaching.vue'
import VolunteerPortal from '@/pages/Volunteer/Portal.vue'
import VolunteerOpportunities from '@/pages/Volunteer/OpportunityBrowser.vue'
import VolunteerShifts from '@/pages/Volunteer/MyShifts.vue'
import VolunteerCertificates from '@/pages/Volunteer/HoursCertificates.vue'
import VolunteerAnnouncements from '@/pages/Volunteer/Announcements.vue'
// Public, no account required. Lazy-loaded: a logged-in operator should not
// pay for the public marketing pages in their initial bundle, and a
// logged-out visitor should not download the whole app to read one story.
const PublicBlogIndex = () => import('@/pages/Public/BlogIndex.vue')
const PublicBlogPost = () => import('@/pages/Public/BlogPost.vue')
import PublicBrowse from '@/pages/Events/PublicBrowse.vue'
import PublicEventDetail from '@/pages/Events/PublicEventDetail.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'login', component: Login, meta: { public: true } },
    // Public event recaps. `public: true` with no `requiresAuth`, so the
    // guard lets a logged-out visitor straight through. Unlike '/', these
    // do NOT bounce a signed-in user to their role landing page — an
    // operator following the "View public page" link should see the page.
    {
      path: '/blog',
      name: 'public-blog',
      component: PublicBlogIndex,
      meta: { public: true },
    },
    {
      path: '/blog/:id',
      name: 'public-blog-post',
      component: PublicBlogPost,
      meta: { public: true },
    },
    // One public list for both audiences. Splitting it asked a visitor to
    // classify themselves as participant or volunteer before they had seen a
    // single event; the choice now lives on the event page, where they've
    // actually read what it is. The old paths redirect so QR codes and links
    // already printed or posted keep working.
    {
      path: '/browse',
      name: 'publicbrowse',
      component: PublicBrowse,
      meta: { public: true },
    },
    { path: '/volunteer/browse', redirect: { name: 'publicbrowse' } },
    { path: '/beneficiary/browse', redirect: { name: 'publicbrowse' } },
    {
      path: '/events/:id',
      name: 'publiceventdetail',
      component: PublicEventDetail,
      meta: { public: true },
    },
    {
      path: '/personalcalendar',
      name: 'personalcalendar',
      component: PersonalCalendar,
      meta: { requiresAuth: true, role: 'beneficiary', requiresProfile: true },
    },
    { path: '/home', name: 'home', component: Home, meta: { requiresAuth: true, role: 'beneficiary' } },
    {
      path: '/eventcalendar',
      name: 'eventcalendar',
      component: EventCalendar,
      meta: { requiresAuth: true, role: 'beneficiary', requiresProfile: true },
    },
    {
      path: '/profile',
      name: 'profile',
      component: Profile,
      meta: { requiresAuth: true, role: 'beneficiary', requiresProfile: true },
    },
    {
      path: '/announcement',
      name: 'announcement',
      component: Announcement,
      meta: { requiresAuth: true, role: 'beneficiary', requiresProfile: true },
    },
    {
      path: '/courses',
      name: 'courses',
      component: Courses,
      meta: { requiresAuth: true, role: 'beneficiary' },
    },
    {
      path: '/courses/:id',
      name: 'coursedetail',
      component: CourseDetail,
      meta: { requiresAuth: true, role: 'beneficiary' },
    },
    {
      path: '/notes',
      name: 'mynotes',
      component: MyNotes,
      meta: { requiresAuth: true, role: 'beneficiary' },
    },
    {
      path: '/achievements',
      name: 'achievements',
      component: Achievements,
      meta: { requiresAuth: true, role: 'beneficiary' },
    },
    {
      path: '/operatordashboard',
      name: 'operatordashboard',
      component: Dashboard,
      meta: { requiresAuth: true, role: 'operator' },
    },
    { path: '/operator', name: 'operator', component: Operators, meta: { requiresAuth: true, role: 'operator' } },
    {
      path: '/operatorannouncement',
      name: 'operatorannouncement',
      component: OperatorAnnouncement,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/operatorattendance',
      name: 'operatorattendance',
      component: OperatorAttendance,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/operatorcalendar',
      name: 'operatorcalendar',
      component: OperatorCalendar,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/operatoraisettings',
      name: 'operatoraisettings',
      component: OperatorAiSettings,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/operatoraiteaching',
      name: 'operatoraiteaching',
      component: OperatorAiTeaching,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/operatorevents/:eventId?',
      name: 'operatorevents',
      component: OperatorEvents,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/viewresponse/:eventId?',
      name: 'operatorresponse',
      component: ViewResponse,
      meta: { requiresAuth: true, role: 'operator' },
    },
    {
      path: '/volunteer',
      redirect: { name: 'volunteeropportunities' },
    },
    {
      path: '/volunteer/portal',
      name: 'volunteerportal',
      component: VolunteerPortal,
      alias: '/volunteer/profile',
      meta: { requiresAuth: true, role: 'volunteer' },
    },
    {
      path: '/volunteer/opportunities',
      name: 'volunteeropportunities',
      component: VolunteerOpportunities,
      meta: { requiresAuth: true, role: 'volunteer' },
    },
    {
      path: '/volunteer/shifts',
      name: 'volunteershifts',
      component: VolunteerShifts,
      meta: { requiresAuth: true, role: 'volunteer' },
    },
    {
      path: '/volunteer/announcements',
      name: 'volunteerannouncements',
      component: VolunteerAnnouncements,
      meta: { requiresAuth: true, role: 'volunteer' },
    },
    {
      path: '/volunteer/certificates',
      name: 'volunteercertificates',
      component: VolunteerCertificates,
      meta: { requiresAuth: true, role: 'volunteer' },
    },
  ],
})

const roleLanding = (role) => {
  switch (role) {
    case 'operator':    return { name: 'operatordashboard' }
    case 'volunteer':   return { name: 'volunteeropportunities' }
    case 'beneficiary':
    default:            return { name: 'home' }
  }
}
router.beforeEach(async (to) => {
  const { user, loadOnce, refresh } = useAuth()
  try {
    await loadOnce()
  } catch (e) {
    // Right after login the session cookie can lose a narrow race against
    // this call (browser hasn't committed Set-Cookie from /auth/verify
    // yet) — shows up as a transient 401, not a real logged-out state.
    // refresh() (not loadOnce()) is used for the retry since loadOnce()
    // shares one in-flight promise across every caller — a second
    // loadOnce() call here could just be handed back this same rejected
    // promise instead of firing a fresh request.
    if (e?.code === 401) {
      try {
        await new Promise((resolve) => setTimeout(resolve, 300))
        await refresh()
      } catch {} // Error handling in the individual pages
    }
  }

  const isAuthed = !!user.value
  const needsAuth = to.meta?.requiresAuth === true
  const isPublic = to.meta?.public === true
  const reqRole = to.meta?.role
  const userRole = user.value?.role

  if (needsAuth && !isAuthed) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (reqRole) {
    const ok = Array.isArray(reqRole) ? reqRole.includes(userRole) : userRole === reqRole
    if (!ok) {
      return roleLanding(userRole)
    }
  }

  // If an authed user visits /login, send them to their home page instead
  if (isPublic && isAuthed && to.name === 'login') {
    return roleLanding(userRole)
  }

  // Check if route requires completed profile
  if (to.meta?.requiresProfile && import.meta.env.VITE_AUTH_DISABLED !== 'true') {
    try {
      // Right after login the session cookie can lose a narrow race
      // against this call (browser hasn't committed Set-Cookie yet),
      // showing up as a transient 401 rather than a real logged-out
      // state — see Home.vue's loadOnceWithRetry for the same issue.
      // One short retry absorbs it instead of misreading it as an
      // incomplete profile.
      let userProfile
      try {
        userProfile = await apiClient.get('/auth/me')
      } catch (e) {
        if (e?.code !== 401) throw e
        await new Promise((resolve) => setTimeout(resolve, 300))
        userProfile = await apiClient.get('/auth/me')
      }

      if (!isProfileComplete(userProfile)) {
        return { name: 'home', query: { isNew: 'True' } }
      }
    } catch (e) {
      console.error('Failed to check profile completeness:', e)
      return { name: 'home', query: { isNew: 'True' } }
    }
  }

  return true
})

export default router
