<template>
  <div>
    <div v-if="beneficiaries.length === 0" class="text-gray-500 text-center py-6">No response yet</div>

    <div v-else class="overflow-x-auto lg:overflow-x-hidden relative">
      <table class="min-w-full border border-gray-200 divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Telegram</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Email</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Present?</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Response</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-gray-700"></th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-for="b in beneficiaries" :key="b.id">
            <td class="px-4 py-2 text-sm text-gray-800">{{ b.name }}</td>
            <td class="px-4 py-2 text-sm text-gray-800">{{ b.telegram }}</td>
            <td class="px-4 py-2 text-sm text-gray-800">{{ b.email }}</td>
            <td class="px-4 py-2 text-sm text-gray-800 text-center align-middle">
              <input
                type="checkbox"
                v-model="b.present"
                @change="$emit('mark-attendance', b)"
                :disabled="hasEventEnded"
                :class="['h-4 w-4', hasEventEnded ? 'cursor-not-allowed opacity-50' : 'accent-purple-600 cursor-pointer']"
              />
            </td>
            <td class="px-4 py-2 text-sm text-gray-800 text-center">
              <RouterLink :to="{ name: 'operatorresponse', params: { eventId }, query: { studentId: b.id } }"
                class="text-purple-600 hover:underline hover:text-purple-800 transition-colors">
                View
              </RouterLink>
            </td>
            <td class="px-4 py-2 text-center">
              <button
                @click="$emit('unregister', b)"
                :disabled="hasEventEnded"
                :class="['relative group', hasEventEnded ? 'text-gray-300 cursor-not-allowed' : 'text-gray-400 hover:text-red-500']"
              >✕
                <span v-if="!hasEventEnded"
                  class="absolute bottom-full mb-1 left-1/2 -translate-x-[60%] bg-gray-700 text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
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
