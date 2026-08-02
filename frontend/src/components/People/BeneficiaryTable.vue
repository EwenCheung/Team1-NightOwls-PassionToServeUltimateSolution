<template>
  <div>
    <StateBlock v-if="beneficiaries.length === 0"
      title="No sign-ups yet"
      description="Members who register for this event will appear here, with their form responses and attendance." />

    <div v-else class="overflow-x-auto lg:overflow-x-hidden relative">
      <table class="ps-table min-w-full">
        <thead>
          <tr>
            <th >Name</th>
            <th >Telegram</th>
            <th >Email</th>
            <th class="!text-center">Present?</th>
            <th class="!text-center">Certificate</th>
            <th class="!text-center">Response</th>
            <th class="!text-center"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in beneficiaries" :key="b.id">
            <td >{{ b.name }}</td>
            <td >{{ b.telegram }}</td>
            <td >{{ b.email }}</td>
            <td class="text-center align-middle">
              <input
                type="checkbox"
                v-model="b.present"
                @change="$emit('mark-attendance', b)"
                :disabled="hasEventEnded"
                :class="['h-5 w-5 rounded-md', hasEventEnded ? 'cursor-not-allowed opacity-50' : 'accent-[var(--color-brand)] cursor-pointer']"
              />
            </td>
            <!-- Three states, not two. Collapsing "present but not issued" into
                 the same dash as "didn't attend" would hide the operator's
                 actual work queue — the people still owed a certificate. -->
            <td class="text-center align-middle whitespace-nowrap">
              <span v-if="b.certificate_issued_at" class="text-xs font-bold text-brand-deep">
                ✓ {{ formatDate(b.certificate_issued_at) }}
              </span>
              <span v-else-if="b.present" class="text-xs font-semibold text-ink-soft">Not issued</span>
              <span v-else class="text-xs text-ink-soft/60">—</span>
            </td>
            <td class="text-center">
              <RouterLink :to="{ name: 'operatorresponse', params: { eventId }, query: { studentId: b.id } }"
                class="text-brand hover:underline hover:text-brand-deep transition-colors">
                View
              </RouterLink>
            </td>
            <td class="text-center">
              <button
                @click="$emit('unregister', b)"
                :disabled="hasEventEnded"
                :class="['relative group', hasEventEnded ? 'text-ink-soft cursor-not-allowed' : 'text-ink-soft hover:text-coral-deep']"
              >✕
                <span v-if="!hasEventEnded"
                  class="absolute bottom-full mb-1 left-1/2 -translate-x-[60%] bg-ink text-white text-xs rounded-lg px-2.5 py-1.5 font-semibold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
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
import StateBlock from '@/components/StateBlock.vue'
defineProps({
  beneficiaries: { type: Array, required: true },
  hasEventEnded: { type: Boolean, default: false },
  eventId: { type: [Number, String], default: null }
})
defineEmits(['mark-attendance', 'unregister'])

// certificate_issued_at rides along on each beneficiary from
// GET /operator/attendance/event — joined server-side rather than fetched
// separately, so there's no second request and no per-row loading state.
function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>
