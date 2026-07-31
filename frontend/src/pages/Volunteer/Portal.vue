<template>
  <div class="min-h-screen bg-gray-50">
    <Header />
    <main class="max-w-2xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold text-gray-900 mb-1">My Profile</h1>
      <p class="text-sm text-gray-500 mb-6">Update your information, skills, and availability.</p>

      <div v-if="loading" class="flex justify-center py-20">
        <div class="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <div v-else-if="loadError" class="rounded-lg bg-red-50 border border-red-200 p-4 text-red-700 text-sm">{{ loadError }}</div>

      <form v-else @submit.prevent="save" class="space-y-6">
        <!-- Avatar -->
        <div class="flex items-center gap-4">
          <img :src="profile.picture || defaultAvatar" class="h-16 w-16 rounded-full object-cover border" />
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Profile Photo</label>
            <input type="file" accept="image/*" @change="onFile" class="text-sm text-gray-500" />
          </div>
        </div>

        <!-- Name -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input v-model="form.name" type="text" placeholder="Your name"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
        </div>

        <!-- Email -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email (optional)</label>
          <input v-model="form.email" type="email" placeholder="you@example.com"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
        </div>

        <!-- Skills -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Skills</label>
          <p class="text-xs text-gray-400 mb-2">Add tags and press Enter or comma</p>
          <div class="flex flex-wrap gap-2 mb-2">
            <span v-for="(skill, i) in form.skills" :key="i"
              class="inline-flex items-center gap-1 bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
              {{ skill }}
              <button type="button" @click="form.skills.splice(i, 1)" class="hover:text-red-500">×</button>
            </span>
          </div>
          <input
            v-model="skillInput"
            type="text"
            placeholder="e.g. First Aid"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            @keydown.enter.prevent="addTag('skills')"
            @keydown.188.prevent="addTag('skills')"
          />
        </div>

        <!-- Languages -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Languages</label>
          <div class="flex flex-wrap gap-2 mb-2">
            <span v-for="(lang, i) in form.languages" :key="i"
              class="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">
              {{ lang }}
              <button type="button" @click="form.languages.splice(i, 1)" class="hover:text-red-500">×</button>
            </span>
          </div>
          <input
            v-model="langInput"
            type="text"
            placeholder="e.g. English"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            @keydown.enter.prevent="addTag('languages')"
            @keydown.188.prevent="addTag('languages')"
          />
        </div>

        <!-- Availability -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Availability</label>
          <div class="grid grid-cols-3 gap-2">
            <label v-for="slot in availabilitySlots" :key="slot.key"
              class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" v-model="form.availability[slot.key]"
                class="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500" />
              {{ slot.label }}
            </label>
          </div>
        </div>

        <!-- Error / success -->
        <p v-if="saveError" class="text-red-500 text-sm">{{ saveError }}</p>
        <p v-if="saved" class="text-green-600 text-sm">Profile saved!</p>

        <button type="submit" :disabled="saving"
          class="w-full rounded-lg bg-purple-600 text-white py-2.5 font-medium hover:bg-purple-700 disabled:opacity-50">
          {{ saving ? 'Saving…' : 'Save Profile' }}
        </button>
      </form>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import { apiClient, api } from '@/utils/api'
import defaultAvatar from '@/assets/profile_picture.png'

const profile   = ref({})
const loading   = ref(true)
const loadError = ref('')
const saving    = ref(false)
const saveError = ref('')
const saved     = ref(false)
const fileRef   = ref(null)

const skillInput = ref('')
const langInput  = ref('')

const form = ref({
  name: '',
  email: '',
  skills: [],
  languages: [],
  availability: {},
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
  } catch (e) {
    loadError.value = e.message || 'Failed to load profile.'
  } finally {
    loading.value = false
  }
})

function onFile(e) { fileRef.value = e.target.files[0] || null }

function addTag(field) {
  const input = field === 'skills' ? skillInput : langInput
  const val = input.value.trim().replace(/,$/, '')
  if (val && !form.value[field].includes(val)) form.value[field].push(val)
  input.value = ''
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
