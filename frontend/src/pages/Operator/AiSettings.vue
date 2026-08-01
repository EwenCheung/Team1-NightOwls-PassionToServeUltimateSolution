<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="mx-auto max-w-[1200px] px-4 md:px-6 mt-8">
    <StateBlock variant="error" title="We couldn't load AI settings" :description="authError" />
  </div>

  <div v-else class="flex justify-center px-4 py-6 md:px-12">
    <div class="w-full max-w-7xl">
      <PageHero
        eyebrow="Operator"
        title="AI"
        highlight="settings"
        lede="Tell the AI who you are and how you'd like it to write. These settings apply everywhere the platform uses AI — event descriptions, task boards, announcements and sign-up forms."
        accent="brand"
      />
      <PageTabs :tabs="AI_TABS" class="mb-6" />

      <div v-if="loading" class="py-16">
        <LoadingScreen />
      </div>

      <StateBlock v-else-if="loadError" variant="error" title="Couldn't load your settings" :description="loadError" />

      <!-- Controls left, preview right. The preview is the primary way to
           understand what a setting does, so it gets equal weight rather than
           being tucked away behind a small button. -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

        <!-- ================= CONTROLS ================= -->
        <div class="space-y-5">

          <section class="ps-card p-5">
            <label for="org-context" class="ps-eyebrow !text-ink">About your organisation</label>
            <p class="text-xs text-ink-soft mt-1.5 mb-3">
              Who you are and who you serve. Every AI feature reads this, so anything you'd otherwise
              have to correct by hand each time belongs here.
            </p>
            <textarea
              id="org-context"
              v-model="form.org_context"
              rows="7"
              :maxlength="MAX_ORG"
              class="w-full rounded-2xl border-2 border-line bg-canvas p-3 text-sm text-ink focus:outline-none focus:border-brand"
            ></textarea>
            <p class="mt-1.5 text-right text-[11px]" :class="orgNearLimit ? 'text-coral-deep font-bold' : 'text-ink-soft'">
              {{ (form.org_context || '').length }} / {{ MAX_ORG }}
            </p>
          </section>

          <section class="ps-card p-5">
            <label for="house-rules" class="ps-eyebrow !text-ink">House rules</label>
            <p class="text-xs text-ink-soft mt-1.5 mb-3">
              Things the AI should always or never do. It follows these when writing, but can't use them
              to change the format the rest of the app expects.
            </p>
            <textarea
              id="house-rules"
              v-model="form.house_rules"
              rows="4"
              :maxlength="MAX_RULES"
              placeholder="e.g. Always mention if an event is free.&#10;Never promise that transport is provided.&#10;Say that halal and vegetarian food is available."
              class="w-full rounded-2xl border-2 border-line bg-canvas p-3 text-sm text-ink placeholder:text-ink-soft/60 focus:outline-none focus:border-brand"
            ></textarea>
            <p class="mt-1.5 text-right text-[11px]" :class="rulesNearLimit ? 'text-coral-deep font-bold' : 'text-ink-soft'">
              {{ (form.house_rules || '').length }} / {{ MAX_RULES }}
            </p>
          </section>

          <section class="ps-card p-5">
            <p class="ps-eyebrow !text-ink">Tone</p>
            <p class="text-xs text-ink-soft mt-1.5 mb-3">How the AI sounds when it writes for you.</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="t in TONES"
                :key="t.value"
                type="button"
                @click="form.tone = t.value"
                :aria-pressed="form.tone === t.value"
                :class="[
                  'rounded-full border-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] transition',
                  form.tone === t.value ? 'border-line bg-lime text-ink' : 'border-line/20 text-ink-soft hover:border-line',
                ]"
              >{{ t.label }}</button>
            </div>
          </section>

          <!-- Deliberately one toggle rather than a "Simple / Standard" pair.
               Two named levels implied one was sub-standard and described the
               READERS; this describes what the AI writes, which is the thing
               actually being controlled. -->
          <section class="ps-card p-5">
            <p class="ps-eyebrow !text-ink">Plain language</p>
            <p class="text-xs text-ink-soft mt-1.5 mb-3">
              Many people read this platform in their second or third language.
            </p>
            <label class="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                v-model="plainLanguage"
                class="mt-0.5 h-5 w-5 flex-shrink-0 cursor-pointer rounded-md border-2 border-line accent-brand"
              />
              <span class="text-sm text-ink">
                Use short sentences and common words, and avoid idioms
                <span class="mt-0.5 block text-xs text-ink-soft">
                  Applies to what beneficiaries read — event descriptions, announcements and sign-up
                  questions. Your own task boards are never changed.
                </span>
              </span>
            </label>
          </section>

          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="ps-btn ps-btn-primary"
              :disabled="!dirty || saving"
              @click="save"
            >{{ saving ? 'Saving…' : 'Save settings' }}</button>

            <button
              type="button"
              class="ps-btn ps-btn-ghost"
              :disabled="!dirty || saving"
              @click="reset"
            >Discard changes</button>

            <span v-if="dirty" class="ps-eyebrow text-coral-deep">Unsaved changes</span>
          </div>

          <p v-if="saveError" class="text-xs font-semibold text-coral-deep">{{ saveError }}</p>

          <p v-if="lastChanged" class="text-xs text-ink-soft">
            Last changed by {{ lastChanged.who }} on {{ lastChanged.when }}.
            These settings are shared by everyone on your team.
          </p>
        </div>

        <!-- ================= PREVIEW ================= -->
        <div class="lg:sticky lg:top-6 space-y-4">
          <section class="ps-card p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="ps-eyebrow !text-ink">Preview</p>
                <p class="text-xs text-ink-soft mt-1.5">
                  Rewrites the same sample event using your current settings, including changes you haven't saved.
                </p>
              </div>
              <button type="button" class="ps-btn ps-btn-primary !min-h-9 !text-xs" :disabled="previewing" @click="preview">
                {{ previewing ? 'Generating…' : 'Preview' }}
              </button>
            </div>

            <!-- Only shown once a preview has run — the sample comes back with
                 the result, so the backend stays the single source of truth for
                 what's being previewed. -->
            <div v-if="sample.description" class="mt-4 rounded-2xl border-2 border-line/15 bg-canvas-deep/50 p-3">
              <p class="ps-eyebrow !text-ink-soft mb-1">Sample event the organiser typed</p>
              <p class="text-xs text-ink-soft italic">"{{ sample.description }}"</p>
            </div>

            <!-- The previous result stays visible while a new one loads, so the
                 pane doesn't flash empty between comparisons. -->
            <div class="relative mt-4 min-h-[9rem]">
              <div v-if="previewError" class="text-xs font-semibold text-coral-deep">{{ previewError }}</div>

              <div v-else-if="!previewOutput" class="flex h-36 items-center justify-center rounded-2xl border-2 border-dashed border-line/25 px-4 text-center">
                <p class="text-xs text-ink-soft">Press Preview to see how the AI would write with these settings.</p>
              </div>

              <div v-else :class="previewing ? 'opacity-40 transition-opacity' : ''">
                <p class="ps-eyebrow !text-ink-soft mb-2">What the AI would write · AI-generated</p>
                <p class="whitespace-pre-line text-sm text-ink">{{ previewOutput }}</p>
              </div>

              <div v-if="previewing && previewOutput" class="absolute inset-0 grid place-items-center">
                <span class="ps-eyebrow text-brand">Generating…</span>
              </div>
            </div>
          </section>

          <!-- Full transparency for whoever wants it, invisible to whoever
               doesn't. Read-only on purpose: the output format below is what
               the rest of the app parses, and editing it would break parsing. -->
          <details v-if="previewPrompt" class="ps-card p-5">
            <summary class="ps-eyebrow !text-ink cursor-pointer">See exactly what the AI is told</summary>
            <p class="mt-2 text-xs text-ink-soft">
              Your settings appear at the top. The required output format is added last and can't be changed here —
              the rest of the app depends on it.
            </p>
            <pre class="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-2xl border-2 border-line/15 bg-canvas-deep/50 p-3 text-[11px] leading-relaxed text-ink-soft">{{ previewPrompt }}</pre>
          </details>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import PageTabs from '@/components/PageTabs.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { apiClient } from '@/utils/api'
import { useAuth } from '@/composables/useAuth'
import { useToast } from '@/composables/useToast'
import { AI_TABS } from '@/constants/aiTabs'

const { loading: loadingUser, error: authError } = useAuth()
const { showSuccess, showError } = useToast()

// Mirrors the caps enforced in backend/models/operator/ai_settings.model.js.
// Duplicated rather than fetched because a character counter that waits on a
// round trip is worse than one that's occasionally out of step with the server,
// and the server rejects anything over the limit regardless.
const MAX_ORG = 2000
const MAX_RULES = 1000

const TONES = [
  { value: 'warm', label: 'Warm' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'formal', label: 'Formal' },
]

const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const saveError = ref('')
const previewing = ref(false)
const previewError = ref('')
const previewOutput = ref('')
const previewPrompt = ref('')
const sample = ref({ description: '' })
const lastChanged = ref(null)

const form = reactive({ org_context: '', house_rules: '', tone: 'warm', beneficiary_reading_level: 'simple' })
let saved = { ...form }

const dirty = computed(() =>
  Object.keys(form).some((k) => (form[k] ?? '') !== (saved[k] ?? ''))
)
// The database keeps a 'simple' | 'standard' enum — a checkbox is only the
// presentation. Kept as an enum server-side so a third level (or a per-audience
// setting) wouldn't need a migration.
const plainLanguage = computed({
  get: () => form.beneficiary_reading_level === 'simple',
  set: (on) => { form.beneficiary_reading_level = on ? 'simple' : 'standard' },
})

const orgNearLimit = computed(() => (form.org_context || '').length > MAX_ORG * 0.9)
const rulesNearLimit = computed(() => (form.house_rules || '').length > MAX_RULES * 0.9)

function apply(settings) {
  form.org_context = settings.org_context ?? ''
  form.house_rules = settings.house_rules ?? ''
  form.tone = settings.tone ?? 'warm'
  form.beneficiary_reading_level = settings.beneficiary_reading_level ?? 'simple'
  saved = { ...form }

  lastChanged.value = settings.updated_at
    ? {
        who: settings.updated_by_name || 'someone on your team',
        when: new Date(settings.updated_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }),
      }
    : null
}

onMounted(async () => {
  try {
    const { settings } = await apiClient.get('/operator/ai-settings')
    apply(settings)
  } catch (e) {
    loadError.value = e.message || 'Failed to load AI settings.'
  } finally {
    loading.value = false
  }
})

async function save() {
  if (!dirty.value || saving.value) return
  saving.value = true
  saveError.value = ''
  try {
    const updated = await apiClient.put('/operator/ai-settings', { ...form })
    apply(updated)
    showSuccess('AI settings saved — every AI feature will use them from now on')
  } catch (e) {
    // Edits are deliberately NOT reverted on failure: the operator may have
    // spent real thought on this text, and throwing it away to show a clean
    // state would be the worst possible response to a failed request.
    saveError.value = e.message || 'Could not save your settings.'
    showError('Could not save your settings')
  } finally {
    saving.value = false
  }
}

function reset() {
  Object.assign(form, saved)
  saveError.value = ''
}

async function preview() {
  if (previewing.value) return
  previewing.value = true
  previewError.value = ''
  try {
    const res = await apiClient.post('/operator/ai-settings/preview', { ...form })
    previewOutput.value = res.output
    previewPrompt.value = res.prompt
    sample.value = res.sample
  } catch (e) {
    previewError.value = e.message || 'Could not generate a preview.'
  } finally {
    previewing.value = false
  }
}
</script>
