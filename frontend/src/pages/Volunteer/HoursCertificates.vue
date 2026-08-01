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
        <h2 class="ps-eyebrow mb-4 text-teal-deep">Certificates</h2>

        <StateBlock v-if="certificates.length === 0"
          title="No certificates yet"
          description="Complete a volunteer shift and your certificate is issued here automatically — ready to download or print." />

        <div v-else class="space-y-3">
          <div
            v-for="cert in certificates"
            :key="cert.certificate_id"
            class="ps-card ps-hover-lift flex items-center gap-4 p-4"
          >
            <div class="grid h-12 w-12 flex-shrink-0 place-items-center rounded-full border-2 border-line bg-lime">
              <svg class="h-5 w-5 text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              <p class="ps-display truncate text-lg">{{ cert.title ?? 'Volunteer Certificate' }}</p>
              <p class="mt-0.5 text-xs text-ink-soft">{{ cert.operator_name }} · {{ formatDate(cert.issued_at) }}</p>
              <p v-if="cert.hours" class="ps-eyebrow mt-1 text-teal-deep">{{ cert.hours }}h</p>
            </div>
            <a
              v-if="cert.certificate_url"
              :href="cert.certificate_url"
              target="_blank"
              rel="noopener"
              class="ps-btn ps-btn-ghost !min-h-10 flex-shrink-0 !text-xs"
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
