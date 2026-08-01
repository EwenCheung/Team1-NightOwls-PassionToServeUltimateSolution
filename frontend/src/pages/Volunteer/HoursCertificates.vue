<template>
  <div class="min-h-screen bg-canvas">
    <Header />
    <main class="max-w-3xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="Volunteer"
        title="Hours &"
        highlight="certificates"
        lede="Every shift you've completed, and the certificates you've earned for them."
        accent="sun"
      />

      <div v-if="loading" class="flex justify-center py-20">
        <LoadingScreen />
      </div>

      <StateBlock v-else-if="error" variant="error" title="Something went wrong" :description="error" />

      <template v-else>
        <!-- Summary cards -->
        <div class="grid grid-cols-2 gap-4 mb-8">
          <div class="ps-card p-5 text-center">
            <p class="ps-display text-5xl">{{ summary.total_shifts ?? 0 }}</p>
            <p class="ps-eyebrow mt-2">Completed Shifts</p>
          </div>
          <div class="ps-card p-5 text-center">
            <p class="ps-display text-5xl">{{ summary.total_hours ?? 0 }}</p>
            <p class="ps-eyebrow mt-2">Total Hours</p>
          </div>
        </div>

        <!-- Certificates list -->
        <h2 class="font-semibold text-ink-soft mb-3">Certificates</h2>

        <div v-if="certificates.length === 0" class="text-center py-12 text-ink-soft text-sm">
          No certificates yet. Complete a shift to earn one.
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="cert in certificates"
            :key="cert.certificate_id"
            class="bg-white rounded-xl border border-line/10 shadow-sm p-4 flex items-center gap-4"
          >
            <div class="h-10 w-10 rounded-full bg-brand-tint flex items-center justify-center flex-shrink-0">
              <svg class="h-5 w-5 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              <p class="font-medium text-ink text-sm truncate">{{ cert.title ?? 'Volunteer Certificate' }}</p>
              <p class="text-xs text-ink-soft">{{ cert.operator_name }} · {{ formatDate(cert.issued_at) }}</p>
              <p v-if="cert.hours" class="text-xs text-brand">{{ cert.hours }}h</p>
            </div>
            <a
              v-if="cert.certificate_url"
              :href="cert.certificate_url"
              target="_blank"
              rel="noopener"
              class="text-xs text-brand hover:underline flex-shrink-0"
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
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import LoadingScreen from '@/components/LoadingScreen.vue'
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
