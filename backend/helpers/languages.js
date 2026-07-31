// Languages offered for AI notes translation. Chosen to reflect languages
// commonly spoken by migrant workers Passion To Serve supports in Singapore.
// Keep this in sync with frontend/src/data/languages.js.
export const SUPPORTED_LANGUAGES = {
  en: "English",
  ta: "Tamil",
  bn: "Bengali",
  zh: "Mandarin Chinese",
  id: "Bahasa Indonesia",
  my: "Burmese",
};

export function languageName(code) {
  return SUPPORTED_LANGUAGES[code] || "English";
}
