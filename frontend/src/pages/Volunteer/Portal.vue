<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-2xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold text-ink mb-1">My Profile</h1>
      <p class="text-sm text-ink-soft mb-6">Update your information, skills, and availability.</p>

      <div v-if="loading" class="flex justify-center py-20">
        <div class="h-8 w-8 border-4 border-brand border-t-transparent rounded-full animate-spin"></div>
      </div>

      <div v-else-if="loadError" class="rounded-lg bg-coral/10 border border-coral/30 p-4 text-coral-deep text-sm">{{ loadError }}</div>

      <form v-else @submit.prevent="save" class="space-y-6">
        <!-- Avatar -->
        <div class="flex items-center gap-4">
          <img :src="profile.picture || defaultAvatar" class="h-16 w-16 rounded-full object-cover border" />
          <div>
            <label class="block text-sm font-medium text-ink-soft mb-1">Profile Photo</label>
            <input type="file" accept="image/*" @change="onFile" class="text-sm text-ink-soft" />
          </div>
        </div>

        <!-- Name -->
        <div>
          <label class="block text-sm font-medium text-ink-soft mb-1">Full Name</label>
          <input v-model="form.name" type="text" placeholder="Your name"
            class="w-full border border-line/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>

        <!-- Email -->
        <div>
          <label class="block text-sm font-medium text-ink-soft mb-1">Email (optional)</label>
          <input v-model="form.email" type="email" placeholder="you@example.com"
            class="w-full border border-line/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>

        <!-- Background + AI skill suggestions -->
        <div>
          <label class="block text-sm font-medium text-ink-soft mb-1">About you (optional)</label>
          <p class="text-xs text-ink-soft mb-2">e.g. "I'm a CS student at NUS" — AI can suggest skills from this</p>
          <textarea
            v-model="form.background"
            rows="2"
            placeholder="Tell us a bit about yourself…"
            class="w-full border border-line/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          ></textarea>
          <button
            type="button"
            :disabled="!form.background.trim() || suggesting"
            @click="suggestSkills"
            class="mt-2 text-sm font-medium text-brand hover:text-brand-deep disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {{ suggesting ? 'Thinking…' : '✨ Suggest Skills' }}
          </button>
          <p v-if="suggestError" class="text-coral-deep text-xs mt-1">{{ suggestError }}</p>

          <div v-if="suggestedSkills.length" class="mt-3">
            <p class="text-xs font-medium text-ink-soft mb-1">AI Suggested — click to add</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="skill in suggestedSkills"
                :key="skill"
                type="button"
                @click="acceptSuggestion(skill)"
                class="text-xs px-2 py-0.5 rounded-full border border-dashed border-brand text-brand hover:bg-brand-tint"
              >
                + {{ skill }}
              </button>
            </div>
          </div>
        </div>

        <!-- Skills -->
        <div>
          <label class="block text-sm font-medium text-ink-soft mb-1">Skills</label>
          <TagCombobox v-model="form.skills" :options="VOLUNTEER_SKILL_OPTIONS" placeholder="e.g. First Aid" chip-color="purple" />
        </div>

        <!-- Languages -->
        <div>
          <label class="block text-sm font-medium text-ink-soft mb-1">Languages</label>
          <TagCombobox v-model="form.languages" :options="SPOKEN_LANGUAGE_OPTIONS" placeholder="e.g. English" chip-color="blue" />
        </div>

        <!-- Availability -->
        <div>
          <label class="block text-sm font-medium text-ink-soft mb-2">Availability</label>
          <div class="grid grid-cols-3 gap-2">
            <label v-for="slot in availabilitySlots" :key="slot.key"
              class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" v-model="form.availability[slot.key]"
                class="h-4 w-4 rounded border-line/20 text-brand focus:ring-brand" />
              {{ slot.label }}
            </label>
          </div>
        </div>

        <!-- Error / success -->
        <p v-if="saveError" class="text-coral-deep text-sm">{{ saveError }}</p>
        <p v-if="saved" class="text-lime-deep text-sm">Profile saved!</p>

        <button type="submit" :disabled="saving"
          class="w-full rounded-lg bg-brand text-white py-2.5 font-medium hover:bg-brand-deep disabled:opacity-50">
          {{ saving ? 'Saving…' : 'Save Profile' }}
        </button>
      </form>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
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
