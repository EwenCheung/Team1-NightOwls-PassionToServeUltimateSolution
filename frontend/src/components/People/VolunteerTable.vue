<template>
  <div>
    <div v-if="loading" class="text-center text-ink-soft py-6">Loading volunteers…</div>

    <StateBlock v-else-if="volunteers.length === 0"
      title="No volunteers yet"
      description="Volunteers who sign up for this event will appear here, with their match score and assigned tasks." />

    <div v-else class="overflow-x-auto lg:overflow-x-hidden relative">
      <table class="ps-table min-w-full">
        <thead>
          <tr>
            <th >Name</th>
            <th >Phone</th>
            <th >Tasks</th>
            <th >Skills</th>
            <th >Languages</th>
            <th class="!text-center">Status</th>
            <th class="!text-center">Hours</th>
            <th class="!text-center">Assign Hours</th>
            <th class="!text-center"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in volunteers" :key="v.assignment_id">
            <td >{{ v.volunteer_name }}</td>
            <td >{{ v.volunteer_phone }}</td>
            <td class="px-4 py-2 text-sm">
              <span v-if="v.roles?.length" class="text-ink">{{ v.roles.join(', ') }}</span>
              <span v-else class="text-ink-soft italic">Not assigned</span>
            </td>
            <td >{{ (v.skills || []).join(', ') }}</td>
            <td >{{ (v.languages || []).join(', ') }}</td>
            <td class="px-4 py-2 text-sm text-ink text-center capitalize">{{ v.status }}</td>
            <td class="text-center">{{ hoursByVolunteer[v.volunteer_id] || 0 }}</td>
            <td class="text-center">
              <div class="flex items-center justify-center gap-1">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  v-model.number="hourInputs[v.volunteer_id]"
                  class="w-16 border border-line/20 rounded px-1 py-0.5 text-sm focus:outline-none focus:border-brand"
                />
                <button
                  @click="assignHours(v)"
                  :disabled="!hourInputs[v.volunteer_id] || hourInputs[v.volunteer_id] <= 0 || assigning === v.volunteer_id"
                  class="px-2 py-1 rounded bg-brand text-white text-xs hover:bg-brand-deep disabled:opacity-50"
                >Assign</button>
              </div>
            </td>
            <td class="text-center">
              <button
                @click="confirmRemove(v)"
                class="relative group text-ink-soft hover:text-coral-deep"
              >✕
                <span class="absolute bottom-full mb-1 left-1/2 -translate-x-[60%] bg-ink text-white text-xs rounded-lg px-2.5 py-1.5 font-semibold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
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
import StateBlock from '@/components/StateBlock.vue'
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
