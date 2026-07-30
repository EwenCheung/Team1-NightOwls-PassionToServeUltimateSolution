<template>
  <Header v-if="!loadingUser" />

  <div v-if="loadingUser" class="max-w-7xl mx-auto p-4 mt-8">
    <LoadingScreen />
  </div>

  <div v-else-if="authError" class="max-w-7xl mx-auto p-4 mt-8 text-red-600">
    {{ authError }}
  </div>

  <div v-else-if="errorMsg" class="max-w-7xl mx-auto p-4 mt-8 text-red-600">
    {{ errorMsg }}
  </div>

  <div v-else>
  <div class="max-w-7xl mx-auto px-4 md:px-8 py-4 pb-0">
    <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-purple-700 mb-2">Response</h1>
        <RouterLink :to="{name: 'operatorevents'}" class="text-purple-600 hover:underline hover:text-purple-800 transition-colors italic">Return to My Events</RouterLink>
    </div>
    <div class="mb-4 relative w-[50%]">
      <label for="beneficiary-select" class="block text-sm font-medium text-gray-700 mb-1">
        Select Beneficiary
      </label>
      <select
        id="beneficiary-select"
        v-model="selectedBeneficiary"
        @change="onSelectBeneficiary"
        class="w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-shadow duration-200 appearance-none"
      >
        <option disabled value="">-- Choose a beneficiary --</option>
        <option v-for="b in beneficiaries" :key="b.beneficiary_id" :value="b.beneficiary_id">
          {{ b.name }}
        </option>
      </select>
      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 pt-6">
        <svg class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
        </svg>
      </div>
    </div>
  </div>
  <div class="max-w-7xl mx-auto px-4 md:px-8 py-4 grid grid-cols-1 md:grid-cols-12 gap-6">
    <!-- Custom Form Responses or No Form Message -->
    <div class="md:col-span-7 space-y-4 overflow-y-auto pr-0 max-h-[80vh] md:pr-2 md:order-1 order-2">
      <!-- Show responses if they exist -->
      <template v-if="responses && responses.length > 0">
        <div v-for="(q, index) in responses" :key="index" class="border border-gray-300 rounded-xl p-4 bg-white shadow-sm animate-fade-in">
          <h3 class="font-semibold text-gray-700 mb-2">{{ q.label }}</h3>
          <p class="mt-1 border-b px-2 py-1 bg-gray-50 text-gray-700">{{ q.answer }}</p>
        </div>
      </template>

      <!-- Show message if no custom form responses -->
      <div v-else-if="selectedBeneficiary && autoCollectedData" class="flex flex-col items-center justify-center h-64 border border-gray-200 rounded-xl bg-gray-50 p-8 animate-fade-in">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <h3 class="text-lg font-semibold text-gray-700 mb-2">No Sign Up Form Created</h3>
        <p class="text-gray-500 text-center">This event does not have any custom registration questions.</p>
      </div>
    </div>

    <div v-if="autoCollectedData && Object.keys(autoCollectedData).length > 0" class="md:col-span-5 bg-purple-100 rounded-xl p-4 overflow-y-auto max-h-[80vh] border md:order-2 order-1 animate-fade-in">
      <h3 class="hidden md:block text-lg font-bold text-gray-700 mb-2">Participant's Information</h3>
      <ul class="text-gray-700 space-y-2">
        <li v-for="(value, field) in autoCollectedData" :key="field">
          <strong>{{ field }}:</strong> {{ value }}
        </li>
      </ul>
      <h3 class="md:hidden italic text-gray-400 text-sm flex justify-end items-end">Participant's Information</h3>
    </div>
  </div>
  </div>
</template>

<script setup>
import Header from '@/components/Header/Header.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
import { ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { apiClient } from '@/utils/api'

const { loading: loadingUser, error: authError, role, loadOnce } = useAuth()
const route = useRoute()
const router = useRouter()

const eventId = route.params.eventId
const beneficiaryId = ref(route.query.beneficiaryId)
const selectedBeneficiary = ref(route.query.beneficiaryId || '')
const beneficiaries = ref([])
const responseID = ref('')
const errorMsg = ref('')

const autoCollectedData = ref({})

onMounted(async () => {
    try {
      await loadOnce();

      if (eventId && beneficiaryId.value) {
        getAllBeneficiaries()
        getAutoCollected()
        getFormResponses()
      }
    } catch (e) {
      console.error('Error initializing View Responses:', e);
    }
  })

async function getAllBeneficiaries() {
  const res = await apiClient.get(`/operator/attendance/event?eventID=${eventId}`)
  beneficiaries.value = res
}

async function onSelectBeneficiary() {
  if (!selectedBeneficiary.value) return

  router.replace({
    name: 'operatorresponse',
    params: { eventId: eventId },
    query: { beneficiaryId: selectedBeneficiary.value },
  })
}

async function getAutoCollected() {
  const res = await apiClient.get(`/operator/attendance/beneficiary?eventID=${eventId}&beneficiaryID=${beneficiaryId.value}`)
  const data = res[0]
  autoCollectedData.value = {
    Name: data.name,
    Email: data.email,
    Telegram: data.telegram,
  }
  responseID.value = data.response_id
}

const responses = ref([])

async function getFormResponses() {
  if (responseID.value) {
    const res = await apiClient.get(`/forms/submissions/${responseID.value}`)
    const answers = res.answers

    const formattedResponses = Object.entries(answers).map(([question, answer], index) => ({
      id: index + 1,
      label: question.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      answer
    }))

    responses.value = formattedResponses
  }
}

watch(
  () => route.query.beneficiaryId,
  async newID => {
    beneficiaryId.value = newID
    selectedBeneficiary.value = newID

    if (eventId && newID) {
      await getAutoCollected()
      await getFormResponses()
    }
  },
  { immediate: true }
)
</script>

<style scoped>
@keyframes fade-in {
  from {
    opacity: 0;
    transform: scale(0.95)
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-fade-in {
  animation: fade-in 0.4s ease-in-out;
}
</style>
