<template>
  <div class="min-h-screen bg-canvas">
    <Header :show-nav="false" :show-profile="false" />
    <main class="max-w-5xl mx-auto px-4 py-8">
      <PageHero
        eyebrow="Programmes"
        title="Events and courses for"
        highlight="our community"
        lede="Distribution days, wellness sessions, and skill-enhancement programmes — browse what's coming up. Sign up takes a free account."
        accent="brand"
      />

      <StateBlock v-if="loading" variant="loading" title="Loading events" />
      <StateBlock v-else-if="error" variant="error" title="We couldn't load events" :description="error" />
      <StateBlock v-else-if="events.length === 0" title="No upcoming events"
        description="Check back soon — new events are posted regularly." />

      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink
          v-for="ev in events"
          :key="ev.event_id"
          :to="`/events/${ev.event_id}`"
          class="ps-card ps-hover-lift flex flex-col overflow-hidden"
        >
          <img v-if="ev.poster" :src="ev.poster" alt="" class="h-40 w-full border-b-2 border-line object-cover" />
          <div class="flex flex-1 flex-col p-4">
            <p class="ps-eyebrow mb-2 text-teal-deep">{{ ev.name }}</p>
            <h2 class="ps-display mb-2 line-clamp-2 text-xl">{{ ev.title }}</h2>
            <p class="text-xs text-ink-soft">
              {{ formatDate(ev.start_ts) }}
              <span v-if="ev.location"> · {{ ev.location }}</span>
            </p>
          </div>
        </RouterLink>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Header from '@/components/Header/Header.vue'
import PageHero from '@/components/PageHero.vue'
import StateBlock from '@/components/StateBlock.vue'
import { apiClient } from '@/utils/api'

const events = ref([])
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const res = await apiClient.get('/public/events')
    events.value = res.data || []
  } catch (e) {
    error.value = e.message || 'Failed to load events.'
  } finally {
    loading.value = false
  }
})

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}
</script>
