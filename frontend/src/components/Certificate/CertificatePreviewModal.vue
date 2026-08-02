<template>
  <div
    class="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-md"
    @click="$emit('close')"
  >
    <div class="ps-card !rounded-[1.75rem] my-auto w-full max-w-4xl p-5" @click.stop>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p class="ps-eyebrow !text-ink">{{ certificate.title }}</p>
          <h2 class="ps-display text-xl mt-0.5">{{ certificate.subtitle }}</h2>
        </div>
        <button class="ps-btn-circle" aria-label="Close" @click="$emit('close')">&times;</button>
      </div>

      <!-- A real, visible preview. The whole reason CertificateSheet keeps its
           visual styles in base CSS rather than inside @media print: a learner
           on a phone should see what they are about to print before a system
           dialog appears over a page where nothing visibly happened. -->
      <div ref="frame" class="mt-4 overflow-hidden rounded-2xl border-2 border-line/15 bg-canvas-deep/40 p-3">
        <CertificateSheet
          ref="sheet"
          :title="certificate.title"
          :recipient-name="recipientName"
          :issued-on="certificate.completed_on"
          :scale="scale"
          orientation="landscape"
        >
          <template #statement>
            <template v-if="certificate.kind === 'track'">
              has completed every lesson in
              <strong>{{ certificate.subtitle }}</strong>
              with Passion to Serve.
            </template>
            <template v-else>
              attended <strong>{{ certificate.subtitle }}</strong>
              organised by Passion to Serve.
            </template>
          </template>

          <template v-if="detailLine" #detail>{{ detailLine }}</template>
        </CertificateSheet>
      </div>

      <div class="mt-4 flex flex-wrap items-center justify-end gap-3">
        <button class="ps-btn ps-btn-ghost" @click="$emit('close')">{{ t('achievements.close') }}</button>
        <button class="ps-btn ps-btn-primary" @click="sheet?.print()">{{ t('achievements.print') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import CertificateSheet from './CertificateSheet.vue'

const props = defineProps({
  certificate: { type: Object, required: true },
  recipientName: { type: String, default: '' },
})
const emit = defineEmits(['close'])
const { t } = useI18n()

const sheet = ref(null)
const frame = ref(null)
const scale = ref(0.5)

// The sheet is a fixed 1123px wide so the preview is truthful; scale it to
// whatever the modal actually has room for, recomputed on resize so rotating a
// phone doesn't leave it cropped or tiny.
const A4_WIDTH = 1123
function fit() {
  const w = frame.value?.clientWidth
  if (w) scale.value = Math.min(1, (w - 24) / A4_WIDTH)
}

const detailLine = computed(() => {
  const c = props.certificate
  if (c.kind === 'track') {
    const n = c.context_json?.lesson_count
    return n ? `${n} lesson${n === 1 ? '' : 's'} completed` : ''
  }
  return c.context_json?.location ? `Held at ${c.context_json.location}` : ''
})

function onEsc(e) { if (e.key === 'Escape') emit('close') }

onMounted(() => {
  fit()
  window.addEventListener('resize', fit)
  document.addEventListener('keydown', onEsc)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', fit)
  document.removeEventListener('keydown', onEsc)
})
</script>
