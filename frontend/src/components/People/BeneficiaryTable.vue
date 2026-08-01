<template>
  <div>
    <div v-if="beneficiaries.length === 0" class="text-ink-soft text-center py-6">No response yet</div>

    <div v-else class="overflow-x-auto lg:overflow-x-hidden relative">
      <table class="min-w-full border border-line/15 divide-y divide-line/15">
        <thead class="bg-canvas">
          <tr>
            <th class="px-4 py-2 text-left text-sm font-medium text-ink-soft">Name</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-ink-soft">Telegram</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-ink-soft">Email</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-ink-soft">Present?</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-ink-soft">Response</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-ink-soft"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-line/15">
          <tr v-for="b in beneficiaries" :key="b.id">
            <td class="px-4 py-2 text-sm text-ink">{{ b.name }}</td>
            <td class="px-4 py-2 text-sm text-ink">{{ b.telegram }}</td>
            <td class="px-4 py-2 text-sm text-ink">{{ b.email }}</td>
            <td class="px-4 py-2 text-sm text-ink text-center align-middle">
              <input
                type="checkbox"
                v-model="b.present"
                @change="$emit('mark-attendance', b)"
                :disabled="hasEventEnded"
                :class="['h-4 w-4', hasEventEnded ? 'cursor-not-allowed opacity-50' : 'accent-[var(--color-brand)] cursor-pointer']"
              />
            </td>
            <td class="px-4 py-2 text-sm text-ink text-center">
              <RouterLink :to="{ name: 'operatorresponse', params: { eventId }, query: { studentId: b.id } }"
                class="text-brand hover:underline hover:text-brand-deep transition-colors">
                View
              </RouterLink>
            </td>
            <td class="px-4 py-2 text-center">
              <button
                @click="$emit('unregister', b)"
                :disabled="hasEventEnded"
                :class="['relative group', hasEventEnded ? 'text-ink-soft cursor-not-allowed' : 'text-ink-soft hover:text-coral-deep']"
              >✕
                <span v-if="!hasEventEnded"
                  class="absolute bottom-full mb-1 left-1/2 -translate-x-[60%] bg-ink text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  Unregister</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
defineProps({
  beneficiaries: { type: Array, required: true },
  hasEventEnded: { type: Boolean, default: false },
  eventId: { type: [Number, String], default: null }
})
defineEmits(['mark-attendance', 'unregister'])
</script>
