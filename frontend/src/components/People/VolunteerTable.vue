<template>
  <div>
    <div v-if="loading" class="text-center text-gray-500 py-6">Loading volunteers…</div>

    <div v-else-if="volunteers.length === 0" class="text-gray-500 text-center py-6">No volunteers yet</div>

    <div v-else class="overflow-x-auto lg:overflow-x-hidden relative">
      <table class="min-w-full border border-gray-200 divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Name</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Phone</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Tasks</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Skills</th>
            <th class="px-4 py-2 text-left text-sm font-medium text-gray-700">Languages</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Status</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Hours</th>
            <th class="px-4 py-2 text-center text-sm font-medium text-gray-700">Assign Hours</th>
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
            <td class="px-4 py-2 text-sm text-gray-800 text-center">{{ hoursByVolunteer[v.volunteer_id] || 0 }}</td>
            <td class="px-4 py-2 text-center">
              <div class="flex items-center justify-center gap-1">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  v-model.number="hourInputs[v.volunteer_id]"
                  class="w-16 border border-gray-300 rounded px-1 py-0.5 text-sm focus:outline-none focus:border-purple-400"
                />
                <button
                  @click="assignHours(v)"
                  :disabled="!hourInputs[v.volunteer_id] || hourInputs[v.volunteer_id] <= 0 || assigning === v.volunteer_id"
                  class="px-2 py-1 rounded bg-purple-600 text-white text-xs hover:bg-purple-700 disabled:opacity-50"
                >Assign</button>
              </div>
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

    <ConfirmUnregisterModal
      :visible="showConfirmModal"
      title="Confirm Remove"
      :message="`Are you sure you want to remove <strong>${volunteerToRemove?.volunteer_name}</strong> from this event?`"
      confirmText="Yes"
      cancelText="No"
      @confirm="removeVolunteer"
      @cancel="showConfirmModal = false; volunteerToRemove = null"
    />
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { apiClient } from '@/utils/api'
import { useToast } from '@/composables/useToast'
import ConfirmUnregisterModal from '@/components/Modal/ConfirmUnregisterModal.vue'

const props = defineProps({
  eventId: { type: [Number, String], required: true }
})

const { showSuccess, showError } = useToast()

const volunteers = ref([])
const hoursByVolunteer = reactive({})
const hourInputs = reactive({})
const loading = ref(false)
const assigning = ref(null)

const showConfirmModal = ref(false)
const volunteerToRemove = ref(null)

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
  } catch (e) {
    console.error('Failed to load volunteers:', e)
    showError('Failed to load volunteers')
  } finally {
    loading.value = false
  }
}

watch(() => props.eventId, loadVolunteers, { immediate: true })

async function assignHours(v) {
  const hours = hourInputs[v.volunteer_id]
  if (!hours || hours <= 0) return
  assigning.value = v.volunteer_id
  try {
    await apiClient.post('/operator/certificates/issue', {
      event_id: props.eventId,
      volunteer_id: v.volunteer_id,
      hours
    })
    hoursByVolunteer[v.volunteer_id] = (hoursByVolunteer[v.volunteer_id] || 0) + Number(hours)
    hourInputs[v.volunteer_id] = null
    showSuccess(`Assigned ${hours} hour(s) to ${v.volunteer_name}`)
  } catch (e) {
    console.error('Failed to assign hours:', e)
    showError('Failed to assign hours')
  } finally {
    assigning.value = null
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
