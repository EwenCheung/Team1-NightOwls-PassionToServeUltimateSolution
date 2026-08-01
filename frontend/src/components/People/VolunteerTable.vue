<template>
  <div>
    <div v-if="loading" class="text-center text-gray-500 py-6">Loading volunteers…</div>

    <div v-else-if="volunteers.length === 0" class="text-gray-500 text-center py-6">No volunteers yet</div>

    <template v-else>
      <!-- Complete Event button -->
      <div class="flex justify-end mb-3">
        <button
          @click="showCompleteConfirm = true"
          class="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 transition-colors"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
          </svg>
          Complete Event
        </button>
      </div>

      <div class="overflow-x-auto lg:overflow-x-hidden relative">
        <table class="min-w-full border border-gray-200 divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
              <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Phone</th>
              <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Tasks</th>
              <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Skills</th>
              <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Languages</th>
              <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Status</th>
              <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">No-shows</th>
              <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Hours Issued</th>
              <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Adjust Hours</th>
              <th class="px-4 py-2 text-center text-sm font-medium text-gray-700"></th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="v in volunteers" :key="v.assignment_id">
              <td class="px-4 py-2 text-sm text-gray-800">{{ v.volunteer_name }}</td>
              <td class="px-4 py-2 text-sm text-gray-800">{{ v.volunteer_phone }}</td>
              <td class="px-4 py-2 text-sm">
                <span v-if="v.roles?.length" class="text-gray-800">{{ v.roles.join(', ') }}</span>
                <span v-else class="text-gray-400 italic">Not assigned</span>
              </td>
              <td class="px-4 py-2 text-sm text-gray-800">{{ (v.skills || []).join(', ') }}</td>
              <td class="px-4 py-2 text-sm text-gray-800">{{ (v.languages || []).join(', ') }}</td>
              <td class="px-4 py-2 text-sm text-gray-800 text-center capitalize">{{ v.status }}</td>
              <td class="px-4 py-2 text-sm text-center">
                <span
                  v-if="v.no_show_count > 0"
                  class="inline-flex items-center gap-1 text-orange-500 font-medium"
                  :title="`${v.no_show_count} no-show(s) across all events`"
                >
                  ⚠️ {{ v.no_show_count }}
                </span>
                <span v-else class="text-gray-300">—</span>
              </td>
              <td class="px-4 py-2 text-sm text-center">
                <span :class="hoursByVolunteer[v.volunteer_id] ? 'text-purple-600 font-medium' : 'text-gray-400'">
                  {{ hoursByVolunteer[v.volunteer_id] || 0 }}h
                </span>
              </td>
              <td class="px-4 py-2 text-center">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  v-model.number="hourInputs[v.volunteer_id]"
                  class="w-20 border border-gray-300 rounded px-1 py-0.5 text-sm focus:outline-none focus:border-purple-400 text-center"
                />
              </td>
              <td class="px-4 py-2 text-center">
                <button
                  @click="confirmRemove(v)"
                  class="relative group text-gray-400 hover:text-red-500"
                >✕
                  <span class="absolute bottom-full mb-1 left-1/2 -translate-x-[60%] bg-gray-700 text-white text-xs rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Remove</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- Remove volunteer confirmation -->
    <ConfirmUnregisterModal
      :visible="showConfirmModal"
      title="Confirm Remove"
      :message="`Are you sure you want to remove <strong>${volunteerToRemove?.volunteer_name}</strong> from this event?`"
      confirmText="Yes"
      cancelText="No"
      @confirm="removeVolunteer"
      @cancel="showConfirmModal = false; volunteerToRemove = null"
    />

    <!-- Complete Event confirmation modal -->
    <div
      v-if="showCompleteConfirm"
      class="fixed inset-0 flex items-center justify-center bg-black/50 z-[9999]"
      @click.self="showCompleteConfirm = false"
    >
      <div class="bg-white p-6 rounded-2xl shadow-2xl max-w-md w-full mx-4 animate-fadeIn">
        <h2 class="text-xl font-bold text-gray-800 mb-1">Complete Event</h2>
        <p class="text-sm text-gray-500 mb-4">
          You are about to complete this event. This will release the following hours to volunteers and mark all assignments as completed.
        </p>

        <!-- Volunteer hours preview -->
        <div class="border border-gray-100 rounded-xl overflow-hidden mb-4">
          <table class="min-w-full divide-y divide-gray-100 text-sm">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-2 text-left text-gray-600 font-medium">Volunteer</th>
                <th class="px-4 py-2 text-center text-gray-600 font-medium">Hours to release</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="v in volunteers" :key="v.volunteer_id">
                <td class="px-4 py-2 text-gray-800">{{ v.volunteer_name }}</td>
                <td class="px-4 py-2 text-center">
                  <span v-if="hourInputs[v.volunteer_id] > 0" class="font-medium text-purple-600">
                    {{ hourInputs[v.volunteer_id] }}h
                  </span>
                  <span v-else class="text-gray-400 italic text-xs">skipped (0h)</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-if="volunteers.some(v => hoursByVolunteer[v.volunteer_id])" class="text-xs text-amber-600 mb-4">
          ⚠ Some volunteers already have hours recorded for this event. Completing will add to their existing total.
        </p>

        <div class="flex justify-end gap-3">
          <button
            @click="showCompleteConfirm = false"
            class="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
          >Cancel</button>
          <button
            @click="completeEvent"
            :disabled="completing"
            class="px-4 py-2 rounded-lg bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 disabled:opacity-50"
          >
            {{ completing ? 'Releasing…' : 'Confirm & Release Hours' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'
import ConfirmUnregisterModal from '@/components/Modal/ConfirmUnregisterModal.vue'

const props = defineProps({
  eventId: { type: [Number, String], required: true },
  volunteerHours: { type: Number, default: 0 },
})

const { showSuccess, showError } = useToast()

const volunteers = ref([])
const hoursByVolunteer = reactive({})
const hourInputs = reactive({})
const loading = ref(false)
const completing = ref(false)

const showConfirmModal = ref(false)
const volunteerToRemove = ref(null)
const showCompleteConfirm = ref(false)

async function loadVolunteers() {
  if (!props.eventId) return
  loading.value = true
  try {
    const [assignments, certificates] = await Promise.all([
      apiClient.get(`/operator/volunteer-assignments/${props.eventId}`),
      apiClient.get(`/operator/certificates/event/${props.eventId}`)
    ])
    volunteers.value = assignments

    Object.keys(hoursByVolunteer).forEach(k => delete hoursByVolunteer[k])
    for (const cert of certificates) {
      hoursByVolunteer[cert.volunteer_id] = (hoursByVolunteer[cert.volunteer_id] || 0) + Number(cert.hours)
    }

    // Pre-fill hour inputs: use event default, but don't override if already issued
    Object.keys(hourInputs).forEach(k => delete hourInputs[k])
    for (const v of assignments) {
      hourInputs[v.volunteer_id] = hoursByVolunteer[v.volunteer_id]
        ? 0
        : (props.volunteerHours || 0)
    }
  } catch (e) {
    console.error('Failed to load volunteers:', e)
    showError('Failed to load volunteers')
  } finally {
    loading.value = false
  }
}

watch(() => props.eventId, loadVolunteers, { immediate: true })

async function completeEvent() {
  completing.value = true
  try {
    const volunteerPayload = volunteers.value.map(v => ({
      volunteer_id: v.volunteer_id,
      hours: hourInputs[v.volunteer_id] || 0,
    }))
    await apiClient.post(`/operator/certificates/event/${props.eventId}/complete`, {
      volunteers: volunteerPayload,
    })
    showSuccess('Event completed! Hours released to volunteers.')
    showCompleteConfirm.value = false
    await loadVolunteers()
  } catch (e) {
    console.error('Failed to complete event:', e)
    showError('Failed to complete event')
  } finally {
    completing.value = false
  }
}

function confirmRemove(v) {
  volunteerToRemove.value = v
  showConfirmModal.value = true
}

async function removeVolunteer() {
  const v = volunteerToRemove.value
  showConfirmModal.value = false
  volunteerToRemove.value = null
  if (!v) return
  try {
    await apiClient.delete(`/operator/volunteer-assignments/${v.assignment_id}`)
    volunteers.value = volunteers.value.filter(x => x.assignment_id !== v.assignment_id)
    showSuccess('Volunteer removed successfully!')
  } catch (e) {
    console.error('Failed to remove volunteer:', e)
    showError('Failed to remove volunteer')
  }
}
</script>

<style scoped>
@keyframes fadeIn {
  0% { opacity: 0; transform: scale(0.95) translateY(10px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
.animate-fadeIn {
  animation: fadeIn 0.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
</style>
