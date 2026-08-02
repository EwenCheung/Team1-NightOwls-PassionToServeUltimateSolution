<template>
  <div
    class="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-md"
    @click="$emit('close')"
  >
    <div class="ps-card !rounded-[1.75rem] my-auto w-full max-w-3xl p-6 text-center" @click.stop>
      <div class="text-5xl" aria-hidden="true">{{ certificate.track_icon || '🏆' }}</div>
      <h2 class="ps-display text-2xl mt-2">{{ t('courseDetail.trackCompleteTitle') }}</h2>
      <p class="text-sm text-ink-soft mt-1.5">
        {{ t('courseDetail.trackCompleteBody', { track: certificate.subtitle }) }}
      </p>

      <!-- The certificate itself, visible. Showing the real document is the
           point — "you earned a certificate" with nothing to look at is a
           claim; this is the thing. -->
      <div ref="frame" class="mt-5 overflow-hidden rounded-2xl border-2 border-line/15 bg-canvas-deep/40 p-3">
        <CertificateSheet
          ref="sheet"
          :title="certificate.title"
          :recipient-name="recipientName"
          :issued-on="certificate.completed_on"
          :scale="scale"
          orientation="landscape"
        >
          <template #statement>
            has completed every lesson in
            <strong>{{ certificate.subtitle }}</strong>
            with Passion to Serve.
          </template>
          <template v-if="lessonCount" #detail>
            {{ lessonCount }} lesson{{ lessonCount === 1 ? '' : 's' }} completed
          </template>
        </CertificateSheet>
      </div>

      <div class="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button class="ps-btn ps-btn-primary" @click="sheet?.print()">
          {{ t('courseDetail.printCertificate') }}
        </button>
        <RouterLink to="/achievements" class="ps-btn ps-btn-ghost">
          {{ t('courseDetail.viewAchievements') }}
        </RouterLink>
        <button class="ps-btn ps-btn-ghost" @click="$emit('close')">
          {{ t('courseDetail.notNow') }}
        </button>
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

const lessonCount = computed(() => props.certificate.context_json?.lesson_count ?? 0)

const A4_WIDTH = 1123
function fit() {
  const w = frame.value?.clientWidth
  if (w) scale.value = Math.min(1, (w - 24) / A4_WIDTH)
}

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
