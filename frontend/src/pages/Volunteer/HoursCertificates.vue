<template>
  <div class="min-h-screen bg-gray-50">
    <Header />
    <main class="max-w-3xl mx-auto px-4 py-8">
      <h1 class="text-2xl font-bold text-gray-900 mb-1">Hours & Certificates</h1>
      <p class="text-sm text-gray-500 mb-6">Your completed volunteer hours and issued certificates.</p>

      <div v-if="loading" class="flex justify-center py-20">
        <div class="h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <div v-else-if="error" class="rounded-lg bg-red-50 border border-red-200 p-4 text-red-700 text-sm">{{ error }}</div>

      <template v-else>
        <!-- Summary cards -->
        <div class="grid grid-cols-2 gap-4 mb-8">
          <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
            <p class="text-3xl font-bold text-purple-700">{{ summary.total_shifts ?? 0 }}</p>
            <p class="text-sm text-gray-500 mt-1">Completed Shifts</p>
          </div>
          <div class="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
            <p class="text-3xl font-bold text-purple-700">{{ summary.total_hours ?? 0 }}</p>
            <p class="text-sm text-gray-500 mt-1">Total Hours</p>
          </div>
        </div>

        <!-- Certificates list -->
        <h2 class="font-semibold text-gray-700 mb-3">Certificates</h2>

        <div v-if="certificates.length === 0" class="text-center py-12 text-gray-400 text-sm">
          No certificates yet. Complete a shift to earn one.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="cert in certificates"
            :key="cert.certificate_id"
            class="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-4"
          >
            <div class="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <svg class="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0
                     3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946
                     3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138
                     3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0
                     00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946
                     3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/>
              </svg>
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-medium text-gray-900 text-sm truncate">{{ cert.title ?? 'Volunteer Certificate' }}</p>
              <p class="text-xs text-gray-400">{{ cert.operator_name }} · {{ formatDate(cert.issued_at) }}</p>
              <p v-if="cert.hours" class="text-xs text-purple-600">{{ cert.hours }}h</p>
            </div>
            <a
              v-if="cert.certificate_url"
              :href="cert.certificate_url"
              target="_blank"
              rel="noopener"
              class="text-xs text-purple-600 hover:underline flex-shrink-0"
            >Download</a>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import { apiClient } from '@/utils/api'

const certificates = ref([])
const summary = ref({})
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const data = await apiClient.get('/volunteer/certificates')
    certificates.value = data.certificates
    summary.value = data.summary
  } catch (e) {
    error.value = e.message || 'Failed to load certificates.'
  } finally {
    loading.value = false
  }
})

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>
