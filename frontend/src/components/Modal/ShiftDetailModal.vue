<template>
  <div class="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center bg-ink/55 backdrop-blur-md p-4 overflow-y-auto" @click="$emit('close')">
    <!-- Wider than a typical detail modal because it carries a three-column
         board; the columns stack on phones so the width only matters on
         desktop, where the operator's board lives too. -->
    <div class="ps-card !rounded-[1.75rem] w-full max-w-lg md:max-w-4xl my-auto max-h-[90vh] overflow-y-auto" @click.stop>
      <!-- Poster / header -->
      <div class="relative">
        <img v-if="shift.poster" :src="shift.poster" alt="" class="h-44 w-full border-b-2 border-line object-cover" />
        <div v-else class="ps-dots h-28 w-full border-b-2 border-line bg-canvas-deep"></div>
        <button
          @click="$emit('close')"
          class="ps-btn-circle absolute right-3 top-3"
          aria-label="Close"
        >&times;</button>
      </div>

      <div class="p-5 space-y-5">
        <div>
          <div class="flex items-start justify-between gap-3">
            <h2 class="ps-display text-2xl">{{ shift.title }}</h2>
            <span :class="statusClass" class="flex-shrink-0 rounded-full border-2 px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.08em]">
              {{ capitalize(shift.status) }}
            </span>
          </div>
          <p v-if="shift.subheader" class="text-sm text-ink-soft mt-1">{{ shift.subheader }}</p>
        </div>

        <!-- When / where / who -->
        <div class="space-y-1.5 text-sm text-ink-soft">
          <p>🗓 {{ formatDate(shift.start_ts) }}, {{ formatTime(shift.start_ts) }} – {{ formatTime(shift.end_ts) }}</p>
          <p v-if="shift.location">📍 {{ shift.location }}</p>
          <p>
            👤 Organised by <span class="font-medium text-ink">{{ shift.operator_name }}</span>
            <a v-if="shift.operator_email" :href="`mailto:${shift.operator_email}`" class="text-brand hover:underline ml-1">
              {{ shift.operator_email }}
            </a>
          </p>
        </div>

        <p v-if="shift.description" class="text-sm text-ink-soft whitespace-pre-line border-t border-line/10 pt-4">
          {{ shift.description }}
        </p>

        <!-- The board itself. Volunteers get the same three columns as the
             operator, but only their own cards lift: see VolunteerKanban's
             onMove guard. Registering interest happens inline on unassigned
             cards; the operator assigns from their side. -->
        <div class="border-t-2 border-line/10 pt-5">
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
import { SG_TZ } from '@/utils/datetime'
import { computed, onMounted, onBeforeUnmount } from 'vue'
import VolunteerKanban from '@/components/Kanban/VolunteerKanban.vue'

const props = defineProps({
  shift: { type: Object, required: true },
  busyTaskId: { type: [Number, String], default: null },
})

const emit = defineEmits(['close', 'express-interest', 'withdraw-interest', 'set-status'])

const statusClass = computed(() => ({
  pending:   'bg-sun/30 text-sun-deep border-sun/50',
  confirmed: 'bg-lime text-ink border-line',
  completed: 'bg-brand-tint text-brand-deep border-brand/25',
  cancelled: 'bg-coral/20 text-coral-deep border-coral/40',
}[props.shift.status] ?? 'bg-canvas-deep text-ink-soft border-line/15'))

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : '' }
function formatDate(ts) { return new Date(ts).toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: SG_TZ }) }
function formatTime(ts) { return new Date(ts).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit', timeZone: SG_TZ }) }

function trapEsc(e) { if (e.key === 'Escape') emit('close') }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))
</script>
