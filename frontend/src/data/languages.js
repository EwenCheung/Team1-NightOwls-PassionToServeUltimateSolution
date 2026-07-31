// Language names shown in the UI, written in each language's own script
// (endonyms). A Tamil speaker scanning this list looks for "தமிழ்", not
// the English word "Tamil", so native names are what belong in a picker.
//
// Language *codes* here must stay in sync with backend/helpers/languages.js.
// The backend deliberately keeps English names ("Tamil", "Bengali") because
// those are used inside AI prompts, where an English instruction is more
// reliable than a native-script one.
export const SUPPORTED_LANGUAGES = {
  en: 'English',
  ta: 'தமிழ்',
  bn: 'বাংলা',
  zh: '中文',
  id: 'Bahasa Indonesia',
  my: 'မြန်မာဘာသာ',
}
