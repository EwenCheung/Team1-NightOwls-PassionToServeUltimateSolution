<template>
  <div>
    <!-- Header edit toggle -->
    <div class="flex justify-end items-center mb-4" v-if="editable && !editing">
  <button
    class="px-3 py-1 text-sm rounded-md bg-blue-100 text-blue-700 hover:bg-blue-200 transition"
    @click="toggleEdit"
  >
    Edit
  </button>
</div>

    <dl class="text-sm text-neutral-700">
      <template v-for="(f, idx) in fields" :key="f.key ?? idx">
        <div class="profile-grid items-start py-1">
          <dt class="text-neutral-500 font-medium">
            {{ f.label }}:
          </dt>

          <!-- Read-only display -->
          <dd
            v-if="!editing || f.readonly"
            class="text-neutral-800 break-words"
            :class="f.key === 'email' ? 'break-all' : ''"
          >
            {{ (items?.[f.key] ?? '') || emptyText }}
          </dd>

          <!-- Editable fields -->
          <dd v-else>
            <!-- Faculty dropdown -->
            <select
              v-if="f.key === 'faculty'"
              v-model="form.faculty"
              class="w-full rounded border px-2 py-1 text-sm border-neutral-300 focus:outline-none focus:ring focus:ring-blue-200 bg-white"
            >
              <option disabled value="">Select faculty</option>
              <option v-for="fac in FACULTIES" :key="fac" :value="fac">{{ fac }}</option>
            </select>

            <!-- Year input -->
            <input
              v-else-if="f.key === 'matri_year'"
              v-model="form.matri_year"
              type="number"
              min="1900"
              max="2999"
              inputmode="numeric"
              class="w-full rounded border px-2 py-1 text-sm border-neutral-300 focus:outline-none focus:ring focus:ring-blue-200"
              @keyup.enter="save"
            />

            <!-- Default text input -->
            <input
              v-else
              v-model="form[f.key]"
              type="text"
              class="w-full rounded border px-2 py-1 text-sm border-neutral-300 focus:outline-none focus:ring focus:ring-blue-200"
              @keyup.enter="save"
            />
          </dd>
        </div>
      </template>
    </dl>

    <!-- Default actions -->
    <div v-if="editing && !useExternalActions" class="flex justify-end mt-4 gap-2">
      <button
        class="px-3 py-2 rounded-md border text-sm hover:bg-neutral-50"
        @click="toggleEdit"
      >
        Cancel
      </button>
      <button
        class="px-4 py-2 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700"
        @click="save"
      >
        Save
      </button>
    </div>
    <slot
      v-if="editing && useExternalActions"
      name="actions"
      :save="save"
    />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const FACULTIES = ['SCIS', 'SOA', 'SOB', 'SOL', 'SOE', 'SOSS', 'CIS']

const props = defineProps({
  items: { type: Object, default: () => ({}) },
  fields: {
    type: Array,
    default: () => [
      { key: 'name',         label: 'Name',                 readonly: true },
      { key: 'email',        label: 'Email',                readonly: true },
      { key: 'telegram',     label: 'Telegram' },
    ],
  },
  emptyText:   { type: String,  default: '—' },
  editable:    { type: Boolean, default: true },   
  startInEdit: { type: Boolean, default: false }, 
  useExternalActions: { type: Boolean, default: false }, 
})

const emit = defineEmits(['save'])

const editing = ref(!!props.startInEdit)
const form = ref({ ...props.items })

watch(() => props.startInEdit, v => { editing.value = !!v })
watch(() => props.items, v => { form.value = { ...v } }, { deep: true })

function toggleEdit () {
  if (!props.editable) return
  editing.value = !editing.value
  form.value = { ...props.items }
}

function save () {
  const payload = { ...form.value }
  if (typeof payload.telegram === 'string')      payload.telegram = payload.telegram.trim()
  if (typeof payload.matri_number === 'string')  payload.matri_number = payload.matri_number.trim()
  if (typeof payload.matri_year === 'string')    payload.matri_year = payload.matri_year.trim()
  if (typeof payload.faculty === 'string')       payload.faculty = payload.faculty.trim()
  emit('save', payload)
  editing.value = false
}
</script>

<style scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 100px 1fr;
  gap: 0.5rem;
}

@media (min-width: 480px) {
  .profile-grid {
    grid-template-columns: 120px 1fr;
  }
}

@media (min-width: 768px) {
  .profile-grid {
    grid-template-columns: 120px 1fr;
  }
}

@media (min-width: 1024px) {
  .profile-grid {
    grid-template-columns: 200px 1fr;
  }
}
</style>
