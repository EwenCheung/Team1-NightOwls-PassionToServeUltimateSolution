<template>
  <div class="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center bg-black/50 p-4 overflow-y-auto" @click="$emit('close')">
    <!-- Wider than a typical detail modal because it carries a three-column
         board; the columns stack on phones so the width only matters on
         desktop, where the operator's board lives too. -->
    <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg md:max-w-4xl my-auto max-h-[90vh] overflow-y-auto" @click.stop>
      <!-- Poster / header -->
      <div class="relative">
        <img v-if="shift.poster" :src="shift.poster" alt="" class="w-full h-40 object-cover rounded-t-2xl" />
        <div v-else class="w-full h-24 bg-purple-50 rounded-t-2xl"></div>
        <button
          @click="$emit('close')"
          class="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-gray-600"
          aria-label="Close"
        >&times;</button>
      </div>

      <div class="p-5 space-y-5">
        <div>
          <div class="flex items-start justify-between gap-3">
            <h2 class="text-lg font-bold text-gray-900">{{ shift.title }}</h2>
            <span :class="statusClass" class="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0">
              {{ capitalize(shift.status) }}
            </span>
          </div>
          <p v-if="shift.subheader" class="text-sm text-gray-500 mt-1">{{ shift.subheader }}</p>
        </div>

        <!-- When / where / who -->
        <div class="space-y-1.5 text-sm text-gray-600">
          <p>🗓 {{ formatDate(shift.start_ts) }}, {{ formatTime(shift.start_ts) }} – {{ formatTime(shift.end_ts) }}</p>
          <p v-if="shift.location">📍 {{ shift.location }}</p>
          <p>
            👤 Organised by <span class="font-medium text-gray-800">{{ shift.operator_name }}</span>
            <a v-if="shift.operator_email" :href="`mailto:${shift.operator_email}`" class="text-purple-600 hover:underline ml-1">
              {{ shift.operator_email }}
            </a>
          </p>
        </div>

        <p v-if="shift.description" class="text-sm text-gray-600 whitespace-pre-line border-t border-gray-100 pt-4">
          {{ shift.description }}
        </p>

        <!-- The board itself. Volunteers get the same three columns as the
             operator, but only their own cards lift: see VolunteerKanban's
             onMove guard. Registering interest happens inline on unassigned
             cards; the operator assigns from their side. -->
        <div class="border-t border-gray-100 pt-4">
          <VolunteerKanban
            :shift="shift"
            :busy-task-id="busyTaskId"
            @express-interest="(t) => $emit('express-interest', t)"
            @withdraw-interest="(t) => $emit('withdraw-interest', t)"
            @set-status="(t, s) => $emit('set-status', t, s)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import VolunteerKanban from '@/components/Kanban/VolunteerKanban.vue'

const props = defineProps({
  shift: { type: Object, required: true },
  busyTaskId: { type: [Number, String], default: null },
})

const emit = defineEmits(['close', 'express-interest', 'withdraw-interest', 'set-status'])

const statusClass = computed(() => ({
  pending:   'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}[props.shift.status] ?? 'bg-gray-100 text-gray-600'))

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : '' }
function formatDate(ts) { return new Date(ts).toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' }) }
function formatTime(ts) { return new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' }) }

function trapEsc(e) { if (e.key === 'Escape') emit('close') }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))
</script>
