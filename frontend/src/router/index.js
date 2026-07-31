import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { apiClient } from '@/utils/api'

import Login from '@/pages/Login.vue'
import PersonalCalendar from '@/pages/Beneficiary/PersonalCalendar.vue'
import Home from '@/pages/Beneficiary/Home.vue'
import EventCalendar from '@/pages/Beneficiary/EventCalendar.vue'
import Profile from '@/pages/Beneficiary/Profile.vue'
import Announcement from '@/pages/Beneficiary/Announcement.vue'
import AiTeacherCourseList from '@/pages/Beneficiary/AiTeacherCourseList.vue'
import AiTeacher from '@/pages/Beneficiary/AiTeacher.vue'
import Dashboard from '@/pages/Operator/Dashboard.vue'
import Operators from '@/pages/Operator/Operators.vue'
import OperatorAnnouncement from '@/pages/Operator/Announcements.vue'
import OperatorAttendance from '@/pages/Operator/AttendanceTaking.vue'
import OperatorEvents from '@/pages/Operator/Events.vue'
import ViewResponse from '@/pages/Operator/ViewResponse.vue'
import OperatorCalendar from '@/pages/Operator/Calendar.vue'
import VolunteerPortal from '@/pages/Volunteer/Portal.vue'
import VolunteerOpportunities from '@/pages/Volunteer/OpportunityBrowser.vue'
import VolunteerShifts from '@/pages/Volunteer/MyShifts.vue'
import VolunteerCertificates from '@/pages/Volunteer/HoursCertificates.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'login', component: Login, meta: { public: true } },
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
      path: '/aiteacher',
      name: 'aiteacher',
      component: AiTeacherCourseList,
      meta: { requiresAuth: true, role: 'beneficiary' },
    },
    {
      path: '/aiteacher/:courseId',
      name: 'aiteacherplayer',
      component: AiTeacher,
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
  const { user, loadOnce } = useAuth()
  try {
    await loadOnce()
  } catch {} // Error handling in the individual pages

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
  if (to.meta?.requiresProfile) {
    try {
      const userProfile = await apiClient.get('/auth/me')
      const hasCompletedProfile = !!userProfile.telegram

      if (!hasCompletedProfile) {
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
