// Curated preset options for the volunteer profile's Languages combobox —
// languages relevant to Singapore's volunteer/migrant-worker population.
// Labels come from the browser's native Intl.DisplayNames rather than being
// hand-typed, so we only maintain the ISO 639-1 code list here.
const LANGUAGE_CODES = [
  'en', 'zh', 'ms', 'ta', 'bn', 'my', 'tl', 'hi', 'ne', 'th', 'id', 'pa', 'vi', 'si', 'km',
]

const displayNames = new Intl.DisplayNames(['en'], { type: 'language' })

export const SPOKEN_LANGUAGE_OPTIONS = LANGUAGE_CODES.map((code) => ({
  value: displayNames.of(code),
  label: displayNames.of(code),
}))
