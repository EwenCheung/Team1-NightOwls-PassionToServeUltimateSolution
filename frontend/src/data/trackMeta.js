// Display copy for each course track. The backend only stores the raw
// slug (see `track` column on the `courses` table) — names/descriptions
// are presentation-only and translated, so they live in i18n messages
// (src/i18n/messages.js, `tracks` key) rather than the DB.
import { i18n } from '@/i18n'

export function trackName(slug) {
  const key = `tracks.${slug}`
  const translated = i18n.global.t(key)
  return translated === key ? slug : translated
}

export function trackDescription(slug) {
  const key = `tracks.${slug}_desc`
  const translated = i18n.global.t(key)
  return translated === key ? '' : translated
}
