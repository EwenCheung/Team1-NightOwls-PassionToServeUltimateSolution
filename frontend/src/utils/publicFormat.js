// Formatting shared by the public blog pages.
//
// Kept out of the i18n system on purpose: these pages are English-only for
// now (the audience is the general public, not beneficiaries reading in
// their own language), and pulling vue-i18n in would mean a logged-out
// visitor loads six locale bundles to read one date.

export function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
