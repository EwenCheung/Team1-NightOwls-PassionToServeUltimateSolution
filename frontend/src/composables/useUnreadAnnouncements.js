import { ref } from 'vue'
import { apiClient } from '@/utils/api'

// Module-level state so the Header badge and the Announcements page share
// one count: marking things read on the page updates the badge without any
// event bus or prop drilling between two unrelated components.
const unreadCount = ref(0)

let inFlight = null

// Beneficiaries and volunteers each have their own announcements tree, but
// identical read semantics — the backend keys reads by role. Mapping the
// role to a base path here keeps every caller role-agnostic.
const BASE_BY_ROLE = {
  beneficiary: '/beneficiary/announcements',
  volunteer: '/volunteer/announcements',
}

export function announcementsBase(role) {
  return BASE_BY_ROLE[role] ?? null
}

export async function refreshUnreadCount(role) {
  const base = announcementsBase(role)
  // Operators post announcements rather than receive them, so there's
  // nothing to count for them.
  if (!base) {
    unreadCount.value = 0
    return 0
  }

  // De-dupe concurrent calls — the Header mounts at roughly the same time
  // the page fetches, and there's no value in two identical requests.
  if (inFlight) return inFlight
  inFlight = apiClient
    .get(`${base}/unread-count`)
    .then((res) => {
      unreadCount.value = Number(res?.count ?? 0)
      return unreadCount.value
    })
    .catch((e) => {
      // Supplementary UI: on failure show no badge rather than an error.
      console.warn('Failed to load unread announcement count:', e)
      unreadCount.value = 0
      return 0
    })
    .finally(() => {
      inFlight = null
    })
  return inFlight
}

export async function markAnnouncementsRead(role, announcementIds) {
  const base = announcementsBase(role)
  if (!base || !announcementIds?.length) return
  try {
    await apiClient.post(`${base}/read`, { announcementIds })
    await refreshUnreadCount(role)
  } catch (e) {
    // Best-effort: if this fails the page still works and the badge simply
    // stays until next time. Not worth interrupting the reader over.
    console.warn('Failed to mark announcements read:', e)
  }
}

export function useUnreadAnnouncements() {
  return { unreadCount, refreshUnreadCount, markAnnouncementsRead, announcementsBase }
}
