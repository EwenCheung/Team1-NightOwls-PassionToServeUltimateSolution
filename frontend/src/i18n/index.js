import { createI18n } from 'vue-i18n'
import { messages } from './messages'

const STORAGE_KEY = 'app_locale'

export function getSavedLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && messages[saved]) return saved
  } catch {
    // ignore (private browsing)
  }
  return 'en'
}

export function saveLocale(locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // ignore
  }
}

export const i18n = createI18n({
  legacy: false, // Composition API mode, matches the rest of the codebase
  globalInjection: true, // makes $t available in templates
  locale: getSavedLocale(),
  fallbackLocale: 'en',
  messages,
})

export function setLocale(locale) {
  if (!messages[locale]) return
  i18n.global.locale.value = locale
  saveLocale(locale)
}

export function currentLocale() {
  return i18n.global.locale.value
}
