<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-2xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="Volunteer"
        title="Your"
        highlight="profile"
        lede="The better we know your skills, languages and availability, the better we can match you to the roles that need them."
        accent="brand"
      />

      <div v-if="loading" class="flex justify-center py-20">
        <LoadingScreen />
      </div>

      <StateBlock v-else-if="loadError" variant="error" title="Something went wrong" :description="loadError" />

      <!-- Filling in a profile is a chore with no visible payoff. This says what
           the payoff is (better matches) and how close they are to it — and the
           missing-field hint names the one thing worth doing next. -->
      <form v-else @submit.prevent="save" class="space-y-6">
        <div class="ps-card p-4">
          <div class="mb-2 flex items-baseline justify-between gap-3">
            <p class="text-sm font-bold text-ink">Profile {{ completion.percent }}% complete</p>
            <p class="text-xs text-ink-soft">{{ completion.hint }}</p>
          </div>
          <div class="h-2.5 overflow-hidden rounded-full border-2 border-line/15 bg-canvas-deep">
            <div
              class="h-full rounded-full transition-all duration-700"
              :class="completion.percent === 100 ? 'bg-lime' : 'bg-brand'"
              :style="{ width: `${completion.percent}%` }"
            ></div>
          </div>
        </div>
        <!-- Avatar -->
        <div class="flex items-center gap-4">
          <img :src="profile.picture || defaultAvatar" alt="" class="h-16 w-16 shrink-0 rounded-full border-2 border-line object-cover" />
          <!-- min-w-0 matters: a file input reports a large intrinsic width and
               will not shrink inside a flex row, which pushed this whole page
               past 320px. -->
          <div class="min-w-0 flex-1">
            <label class="ps-label">Profile Photo</label>
            <input
              type="file"
              accept="image/*"
              @change="onFile"
              class="block w-full max-w-full text-sm text-ink-soft
                     file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-full file:border-2
                     file:border-line file:bg-lime file:px-4 file:text-sm file:font-bold file:text-ink"
            />
          </div>
        </div>

        <!-- Name -->
        <div>
          <label class="ps-label">Full Name</label>
          <input v-model="form.name" type="text" placeholder="Your name"
            class="ps-input" />
        </div>

        <!-- Email -->
        <div>
          <label class="ps-label">Email (optional)</label>
          <input v-model="form.email" type="email" placeholder="you@example.com"
            class="ps-input" />
        </div>

        <!-- Background + AI skill suggestions -->
        <div>
          <label class="ps-label">About you (optional)</label>
          <p class="mb-2 text-xs text-ink-soft">e.g. “I’m a CS student at NUS” — AI can suggest skills from this</p>
          <textarea
            v-model="form.background"
            rows="2"
            placeholder="Tell us a bit about yourself…"
            class="ps-input"
          ></textarea>
          <button
            type="button"
            :disabled="!form.background.trim() || suggesting"
            @click="suggestSkills"
            class="ps-btn ps-btn-lime mt-3 !min-h-10 !text-xs disabled:!bg-canvas-deep"
          >
            {{ suggesting ? 'Thinking…' : '✨ Suggest Skills' }}
          </button>
          <p v-if="suggestError" class="text-coral-deep text-xs mt-1">{{ suggestError }}</p>

          <div v-if="suggestedSkills.length" class="mt-3">
            <p class="ps-eyebrow mb-2 text-teal-deep">AI suggested — tap to add</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="skill in suggestedSkills"
                :key="skill"
                type="button"
                @click="acceptSuggestion(skill)"
                class="ps-btn !min-h-9 !border-dashed !bg-white !px-3 !text-xs hover:!bg-lime"
              >
                + {{ skill }}
              </button>
            </div>
          </div>
        </div>

        <!-- Skills -->
        <div>
          <label class="ps-label">Skills</label>
          <TagCombobox v-model="form.skills" :options="VOLUNTEER_SKILL_OPTIONS" placeholder="e.g. First Aid" chip-color="lime" />
        </div>

        <!-- Languages -->
        <div>
          <label class="ps-label">Languages</label>
          <TagCombobox v-model="form.languages" :options="SPOKEN_LANGUAGE_OPTIONS" placeholder="e.g. English" chip-color="blue" />
        </div>

        <!-- Availability -->
        <div>
          <label class="ps-label">Availability</label>
          <div class="grid grid-cols-3 gap-2">
            <label v-for="slot in availabilitySlots" :key="slot.key"
              class="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-1 text-sm font-semibold transition-colors hover:bg-brand-tint/60">
              <input type="checkbox" v-model="form.availability[slot.key]"
                class="h-5 w-5 rounded-md border-2 border-line/25 accent-[var(--color-brand)]" />
              {{ slot.label }}
            </label>
          </div>
        </div>

        <!-- Error / success -->
        <p v-if="saveError" class="text-sm font-semibold text-coral-deep">{{ saveError }}</p>
        <p v-if="saved" class="inline-flex items-center gap-2 rounded-full border-2 border-line bg-lime px-4 py-1.5 text-sm font-bold text-ink">Profile saved</p>

        <button type="submit" :disabled="saving"
          class="ps-btn ps-btn-primary w-full !min-h-12">
          {{ saving ? 'Saving…' : 'Save Profile' }}
        </button>
      </form>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import TagCombobox from '@/components/Form/TagCombobox.vue'
import { apiClient, api } from '@/utils/api'
import defaultAvatar from '@/assets/profile_picture.png'
import { VOLUNTEER_SKILL_OPTIONS } from '@/constants/volunteerSkills'
import { SPOKEN_LANGUAGE_OPTIONS } from '@/constants/spokenLanguages'

const profile   = ref({})
const loading   = ref(true)
const loadError = ref('')
const saving    = ref(false)
const saveError = ref('')
const saved     = ref(false)
const fileRef   = ref(null)

const suggesting      = ref(false)
const suggestError    = ref('')
const suggestedSkills = ref([])

const form = ref({
  name: '',
  email: '',
  skills: [],
  languages: [],
  availability: {},
  background: '',
})

// The four fields the match scorer actually reads, weighted equally. Skills and
// languages are what move a score most, so those are named first in the hint.
const completion = computed(() => {
  const f = form.value
  const filled = [
    !!f.name.trim(),
    f.skills.length > 0,
    f.languages.length > 0,
    Object.values(f.availability || {}).some(Boolean),
  ]
  const percent = Math.round((filled.filter(Boolean).length / filled.length) * 100)
  const missing = ['your name', 'some skills', 'the languages you speak', 'when you’re free']
    .filter((_, i) => !filled[i])
  return {
    percent,
    hint: missing.length
      ? `Add ${missing[0]} for better matches`
      : 'Everything the matcher needs — nice one',
  }
})

const availabilitySlots = [
  { key: 'mon_morning',   label: 'Mon Morning' },
  { key: 'mon_afternoon', label: 'Mon Afternoon' },
  { key: 'mon_evening',   label: 'Mon Evening' },
  { key: 'tue_morning',   label: 'Tue Morning' },
  { key: 'tue_afternoon', label: 'Tue Afternoon' },
  { key: 'tue_evening',   label: 'Tue Evening' },
  { key: 'wed_morning',   label: 'Wed Morning' },
  { key: 'wed_afternoon', label: 'Wed Afternoon' },
  { key: 'wed_evening',   label: 'Wed Evening' },
  { key: 'thu_morning',   label: 'Thu Morning' },
  { key: 'thu_afternoon', label: 'Thu Afternoon' },
  { key: 'thu_evening',   label: 'Thu Evening' },
  { key: 'fri_morning',   label: 'Fri Morning' },
  { key: 'fri_afternoon', label: 'Fri Afternoon' },
  { key: 'fri_evening',   label: 'Fri Evening' },
  { key: 'sat_morning',   label: 'Sat Morning' },
  { key: 'sat_afternoon', label: 'Sat Afternoon' },
  { key: 'sat_evening',   label: 'Sat Evening' },
  { key: 'sun_morning',   label: 'Sun Morning' },
  { key: 'sun_afternoon', label: 'Sun Afternoon' },
  { key: 'sun_evening',   label: 'Sun Evening' },
]

onMounted(async () => {
  try {
    const [data] = await apiClient.get('/volunteer/profile')
    profile.value = data ?? {}
    form.value.name       = data?.name       ?? ''
    form.value.email      = data?.email      ?? ''
    form.value.skills     = data?.skills     ?? []
    form.value.languages  = data?.languages  ?? []
    form.value.availability = data?.availability ?? {}
    form.value.background   = data?.background   ?? ''
  } catch (e) {
    loadError.value = e.message || 'Failed to load profile.'
  } finally {
    loading.value = false
  }
})

function onFile(e) { fileRef.value = e.target.files[0] || null }

async function suggestSkills() {
  suggestError.value = ''
  suggesting.value = true
  try {
    const json = await apiClient.post('/volunteer/profile/suggest-skills', { background: form.value.background })
    suggestedSkills.value = (json.skills || []).filter((s) => !form.value.skills.includes(s))
  } catch {
    suggestError.value = "Couldn't get suggestions, try again"
  } finally {
    suggesting.value = false
  }
}

function acceptSuggestion(skill) {
  if (!form.value.skills.includes(skill)) form.value.skills.push(skill)
  suggestedSkills.value = suggestedSkills.value.filter((s) => s !== skill)
}

async function save() {
  saveError.value = ''
  saved.value = false
  saving.value = true
  try {
    const body = new FormData()
    if (form.value.name)                       body.append('name',         form.value.name)
    if (form.value.email)                      body.append('email',        form.value.email)
    if (form.value.skills.length)              body.append('skills',       JSON.stringify(form.value.skills))
    if (form.value.languages.length)           body.append('languages',    JSON.stringify(form.value.languages))
    body.append('availability', JSON.stringify(form.value.availability))
    if (form.value.background)                 body.append('background',   form.value.background)
    if (fileRef.value)                         body.append('file',         fileRef.value)

    const res = await api('/volunteer/profile', { method: 'PATCH', body })
    const json = await res.json()
    profile.value = json.profile ?? profile.value
    saved.value = true
  } catch (e) {
    saveError.value = e.message || 'Failed to save profile.'
  } finally {
    saving.value = false
  }
}
</script>
