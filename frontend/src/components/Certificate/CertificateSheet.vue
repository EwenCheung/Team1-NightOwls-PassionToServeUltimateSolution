<template>
  <!-- Teleported to <body> only while printing, so the printed page is a direct
       child of body and every sibling can be hidden. The alternative — a fixed
       overlay left inside the page tree, as VolunteerCertificate does — leaves
       the rest of the document in flow and produces trailing blank pages
       whenever the page behind it is taller than one sheet. -->
  <Teleport to="body" :disabled="!printing">
    <div
      ref="sheetEl"
      class="cert-sheet"
      :class="[`cert-${orientation}`, printing ? 'ps-print-target' : '']"
      :style="printing ? null : previewStyle"
    >
      <div class="cert-border">
        <header class="cert-header">
          <img :src="logo" class="cert-logo-img" alt="" />
          <div class="cert-logo">{{ orgName }}</div>
          <div class="cert-tagline">{{ tagline }}</div>
        </header>

        <div class="cert-divider"></div>

        <div class="cert-inner">
          <div class="cert-title">{{ title }}</div>
          <p class="cert-intro">{{ introLine }}</p>
          <p class="cert-name">{{ recipientName || recipientFallback }}</p>
          <p class="cert-statement"><slot name="statement" /></p>
          <p v-if="$slots.detail" class="cert-detail"><slot name="detail" /></p>
        </div>

        <footer class="cert-footer">
          <div class="cert-sig-block">
            <div class="cert-sig-line"></div>
            <div class="cert-sig-label">{{ signatoryLabel }}</div>
            <div class="cert-sig-org">{{ orgName }}</div>
          </div>
          <div class="cert-date-block">
            <div class="cert-issued-label">{{ dateLabel }}</div>
            <div class="cert-issued-date">{{ formattedDate }}</div>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import logo from '@/assets/passiontoserve.png'

// A generalised, printable certificate.
//
// The document's own wording is ENGLISH ON PURPOSE, even though the rest of the
// beneficiary UI is translated into six languages. Two reasons, both hard:
//   - the sheet is set in a serif face that has no Tamil, Bengali or Burmese
//     glyphs, so a translated certificate would print as tofu boxes;
//   - the reader of this document is an employer or agency in Singapore, not
//     the learner. A certificate they cannot read has negative value.
// Every string is a prop, so a bilingual variant later is a prop change rather
// than a rewrite. Please don't "fix" the call sites to use t().
const props = defineProps({
  title: { type: String, required: true },
  recipientName: { type: String, default: '' },
  recipientFallback: { type: String, default: 'Recipient' },
  introLine: { type: String, default: 'This is to certify that' },
  signatoryLabel: { type: String, default: 'Authorised Signatory' },
  dateLabel: { type: String, default: 'Date Issued' },
  orgName: { type: String, default: 'Passion to Serve' },
  tagline: { type: String, default: 'Empowering Migrant Workers in Singapore' },

  // The PERSISTED date the award was earned. Not optional and not defaulted to
  // today: VolunteerCertificate computes `new Date()` at setup, which means
  // reprinting a 2026 certificate in 2027 prints 2027 — fatal for a document
  // somebody shows an employer.
  issuedOn: { type: [String, Number, Date], required: true },
  dateLocale: { type: String, default: 'en-SG' },

  orientation: { type: String, default: 'landscape' }, // landscape | portrait
  // Shrinks the fixed A4 sheet to fit a card or a modal. Layout is unaffected —
  // the sheet keeps its real dimensions so the preview is truthful.
  scale: { type: Number, default: 1 },
})

const sheetEl = ref(null)
const printing = ref(false)

const A4 = { landscape: { w: 1123, h: 794 }, portrait: { w: 794, h: 1123 } }

const previewStyle = computed(() => {
  const { w, h } = A4[props.orientation] ?? A4.landscape
  return {
    transform: `scale(${props.scale})`,
    transformOrigin: 'top left',
    // transform doesn't affect layout, so the wrapper would keep the unscaled
    // footprint and blow out the page. Pin the box to the scaled size.
    width: `${w}px`,
    height: `${h}px`,
    marginRight: `${-w * (1 - props.scale)}px`,
    marginBottom: `${-h * (1 - props.scale)}px`,
  }
})

const formattedDate = computed(() => {
  const d = new Date(props.issuedOn)
  if (Number.isNaN(d.getTime())) return ''
  const opts = { day: 'numeric', month: 'long', year: 'numeric' }
  try {
    return new Intl.DateTimeFormat(props.dateLocale, opts).format(d)
  } catch {
    // Intl throws RangeError on a tag the engine doesn't know, and support for
    // my/bn varies. Never let a locale cost someone their certificate.
    return new Intl.DateTimeFormat('en-SG', opts).format(d)
  }
})

async function print() {
  // The @page rule is injected transiently and removed afterwards. It cannot
  // be scoped — `scoped` mangles class selectors, not at-rules — so a rule left
  // in the global sheet by one certificate silently sets the orientation for
  // every other one on the page. That is a live bug between
  // VolunteerCertificate (landscape) and VolunteerServiceRecord (portrait).
  const style = document.createElement('style')
  style.textContent = `@page { size: A4 ${props.orientation}; margin: 12mm }`
  document.head.appendChild(style)

  printing.value = true
  document.documentElement.classList.add('ps-printing')
  await nextTick() // let the Teleport actually move the node before printing

  const cleanup = () => {
    style.remove()
    printing.value = false
    document.documentElement.classList.remove('ps-printing')
  }
  // addEventListener rather than window.onafterprint = …, which clobbers any
  // other handler and leaks one per print.
  window.addEventListener('afterprint', cleanup, { once: true })
  window.print()
}

defineExpose({ print, sheetEl })
</script>

<style scoped>
/* Visual styling lives in BASE css, not inside @media print. VolunteerCertificate
   puts everything inside @media print and is display:none on screen, so there is
   no preview at all — a learner on a phone taps "Print", a system sheet appears
   over a page where visibly nothing happened, and cancels. */
.cert-sheet {
  background: white;
  font-family: Georgia, 'Times New Roman', serif;
  padding: 40px;
  box-sizing: border-box;
  /* Without this Chrome drops the border and heading colours in its default
     print settings and the certificate comes out as a plain outline. */
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}

.cert-border {
  border: 6px double #6d28d9;
  height: 100%;
  padding: 32px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.cert-header { text-align: center; }
.cert-logo-img { width: 72px; height: 72px; object-fit: contain; margin: 0 auto 6px; }
.cert-logo {
  font-size: 28px; font-weight: bold; color: #6d28d9;
  letter-spacing: 2px; text-transform: uppercase;
}
.cert-tagline { font-size: 12px; color: #7c3aed; margin-top: 4px; font-style: italic; }

.cert-divider {
  width: 80%; height: 2px; margin: 16px auto;
  background: linear-gradient(to right, transparent, #7c3aed, transparent);
}

.cert-inner {
  flex: 1;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  text-align: center;
}

.cert-title {
  font-size: 26px; font-weight: bold; color: #1f2937;
  letter-spacing: 1px; text-transform: uppercase; margin-bottom: 20px;
}
.cert-intro { font-size: 15px; color: #6b7280; margin-bottom: 10px; }
.cert-name {
  font-size: 34px; color: #6d28d9; font-weight: bold;
  margin-bottom: 14px; padding-bottom: 6px;
  border-bottom: 1px solid #e5e7eb; display: inline-block; min-width: 340px;
}
.cert-statement { font-size: 16px; color: #374151; line-height: 1.7; max-width: 70%; }
.cert-detail { font-size: 13px; color: #6b7280; margin-top: 14px; max-width: 70%; }

.cert-footer {
  display: flex; justify-content: space-between; align-items: flex-end;
  margin-top: 24px;
}
.cert-sig-line { width: 200px; border-bottom: 1px solid #374151; margin-bottom: 6px; }
.cert-sig-label { font-size: 12px; color: #6b7280; }
.cert-sig-org { font-size: 13px; color: #1f2937; font-weight: bold; }
.cert-date-block { text-align: right; }
.cert-issued-label { font-size: 12px; color: #6b7280; }
.cert-issued-date { font-size: 13px; color: #1f2937; font-weight: bold; }

/* Printing: the sheet has been teleported to <body>, so drop the preview
   scaling and let it fill the page. Hiding its siblings is done globally in
   input.css, since a scoped block can't reach body's other children. */
@media print {
  .cert-sheet.ps-print-target {
    width: 100% !important;
    height: auto !important;
    min-height: 100vh;
    transform: none !important;
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
  }
}
</style>
