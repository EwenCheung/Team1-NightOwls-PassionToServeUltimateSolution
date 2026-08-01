<template>
  <div class="min-h-screen bg-gray-50">
    <Header />
    <main class="max-w-4xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold text-gray-900 mb-1">Hours & Certificates</h1>
      <p class="text-sm text-gray-500 mb-6">Your completed volunteer hours and issued certificates.</p>

      <div v-if="loading" class="flex justify-center py-20">
        <div class="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-red-700 text-sm">{{ error }}</div>

      <template v-else>
        <!-- Top section: summary (left) + org card (right) -->
        <div class="flex flex-col md:flex-row gap-6 mb-8">
          <!-- Left: summary -->
          <div class="flex-1">
            <h2 class="text-lg font-semibold text-gray-800 mb-3">Your volunteering summary</h2>
            <div class="grid grid-cols-2 gap-4">
              <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
                <p class="text-4xl font-bold text-purple-700">{{ summary.total_hours ?? 0 }}</p>
                <p class="text-sm text-gray-500 mt-1">Total Hours</p>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
                <p class="text-4xl font-bold text-purple-700">{{ summary.total_shifts ?? 0 }}</p>
                <p class="text-sm text-gray-500 mt-1">Completed Shifts</p>
              </div>
            </div>

            <!-- Download certificate button -->
            <button
              @click="printCertificate"
              :disabled="!summary.total_hours || summary.total_hours <= 0"
              class="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
              :class="summary.total_hours > 0
                ? 'bg-purple-600 text-white hover:bg-purple-700'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Certificate
            </button>

            <!-- Download service record button -->
            <button
              @click="printServiceRecord"
              :disabled="!summary.total_hours || summary.total_hours <= 0"
              class="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors border"
              :class="summary.total_hours > 0
                ? 'border-purple-300 text-purple-700 hover:bg-purple-50'
                : 'border-gray-200 text-gray-400 cursor-not-allowed'"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download Service Record
            </button>

            <p v-if="!summary.total_hours || summary.total_hours <= 0" class="text-xs text-gray-400 text-center mt-1">
              Complete a shift to unlock your certificate.
            </p>
          </div>

          <!-- Right: org card -->
          <div class="md:w-64">
            <h2 class="text-lg font-semibold text-gray-800 mb-3">I am volunteering for</h2>
            <div class="bg-purple-50 border border-purple-100 rounded-xl p-4">
              <p class="font-semibold text-gray-900 text-sm">Passion to Serve</p>
              <p class="text-xs text-gray-500 mt-1 leading-relaxed">
                Supporting migrant workers in Singapore through distribution, wellness, and skill-enhancement events.
              </p>
            </div>
          </div>
        </div>

        <!-- Session list -->
        <h2 class="font-semibold text-gray-700 mb-3">Volunteer Sessions</h2>

        <div v-if="certificates.length === 0" class="text-center py-12 text-gray-400 text-sm">
          No sessions yet. Complete a shift to see your history here.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="cert in certificates"
            :key="cert.certificate_id"
            class="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-4"
          >
            <!-- Icon -->
            <div class="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
              <svg class="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>

            <!-- Details -->
            <div class="flex-1 min-w-0">
              <p class="font-semibold text-gray-900 text-sm">{{ cert.title ?? 'Passion to Serve Event' }}</p>
              <p class="text-xs text-gray-500 mt-0.5">
                <span v-if="cert.start_ts && cert.end_ts">
                  {{ formatDate(cert.start_ts) }} – {{ formatDate(cert.end_ts) }}
                </span>
                <span v-else>{{ formatDate(cert.issued_at) }}</span>
                <span v-if="cert.operator_name"> · {{ cert.operator_name }}</span>
              </p>
            </div>

            <!-- Hours badge -->
            <div class="flex-shrink-0 bg-purple-50 border border-purple-100 rounded-lg px-3 py-1.5 text-center">
              <p class="text-base font-bold text-purple-700 leading-none">{{ cert.hours }}</p>
              <p class="text-xs text-purple-500 mt-0.5">hrs</p>
            </div>
          </div>
        </div>
      </template>
    </main>

    <!-- Hidden printable components (made visible per print mode) -->
    <VolunteerCertificate
      :volunteerName="volunteerName"
      :totalHours="Number(summary.total_hours ?? 0)"
    />
    <VolunteerServiceRecord
      :volunteerName="volunteerName"
      :totalHours="Number(summary.total_hours ?? 0)"
      :certificates="certificates"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import VolunteerCertificate from '@/components/Volunteer/VolunteerCertificate.vue'
import VolunteerServiceRecord from '@/components/Volunteer/VolunteerServiceRecord.vue'
import { apiClient } from '@/utils/api'

const certificates = ref([])
const summary = ref({})
const volunteerName = ref('')
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const data = await apiClient.get('/volunteer/certificates')
    certificates.value = data.certificates
    summary.value = data.summary
    volunteerName.value = data.volunteerName ?? ''
  } catch (e) {
    error.value = e.message || 'Failed to load certificates.'
  } finally {
    loading.value = false
  }
})

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}

function printWithElement(elementId) {
  const el = document.getElementById(elementId)
  if (!el) return
  el.classList.add('print-active')
  window.onafterprint = () => el.classList.remove('print-active')
  window.print()
}

function printCertificate() {
  printWithElement('volunteer-certificate')
}

function printServiceRecord() {
  printWithElement('volunteer-service-record')
}
</script>
