<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[111]" @click="!submitting && closeOnBackdrop && $emit('close')">
      <!-- dialog -->
      <div class="absolute inset-0 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div @click.stop
          class="w-full max-w-3xl bg-white rounded-2xl shadow-xl overflow-hidden
                 max-h-[calc(100dvh-2rem)] md:max-h-[calc(100dvh-4rem)] flex flex-col"
        >
          <!-- Header -->
          <div class="relative shrink-0 p-6 border-b">
            <h2 class="text-2xl font-semibold text-neutral-900">
              {{ isUnregistering ? 'Confirm Unregistration' : 'Complete Registration' }}
            </h2>
            <p class="text-neutral-500 mt-1">
              {{ isUnregistering ? 'Are you sure you want to unregister?' : 'Please fill out the form below to complete your registration' }}
            </p>

            <button
              class="absolute top-4 right-4 bg-gray-100 rounded-full hover:bg-gray-200 flex items-center justify-center
                      w-9 h-9 transition"
              aria-label="Close"
              @click="!submitting && $emit('close')"
            >
              <svg xmlns="http://www.w3.org/2000/svg"
                   viewBox="0 0 24 24"
                   fill="none"
                   stroke="currentColor"
                   stroke-width="2"
                   stroke-linecap="round"
                   stroke-linejoin="round"
                   class="w-4 h-4 text-gray-700">
                <path d="M6 6l12 12M6 18L18 6" />
              </svg>
            </button>
          </div>

          <!-- Scrollable form content -->
          <div v-if="!isUnregistering" class="flex-1 overflow-y-auto p-6">
            <div v-if="loading" class="flex justify-center items-center py-8">
              <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>

            <div v-else-if="errorMsg" class="text-red-600 p-4 bg-red-50 rounded-lg">
              {{ errorMsg }}
            </div>

            <div v-else-if="formQuestions.length > 0" class="space-y-6">
              <div v-for="(question, index) in formQuestions" :key="question.name || index" class="space-y-2">
                <label class="block text-sm font-medium text-gray-700">
                  {{ question.label }}
                  <span v-if="question.required" class="text-red-500">*</span>
                </label>
                <textarea
                  v-if="question.type === 'text' || !question.type"
                  v-model="formAnswers[question.name]"
                  :required="question.required"
                  :maxlength="question.maxLen || 500"
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  rows="3"
                  :placeholder="`Enter your answer ${question.maxLen ? '(max ' + question.maxLen + ' characters)' : ''}`"
                ></textarea>
                <p v-if="question.type === 'text' && question.maxLen" class="text-xs text-gray-500 text-right">
                  {{ (formAnswers[question.name] || '').length }} / {{ question.maxLen }}
                </p>

                <select
                  v-else-if="question.type === 'dropdown'"
                  v-model="formAnswers[question.name]"
                  :required="question.required"
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                >
                  <option value="" disabled>Select an option</option>
                  <option v-for="opt in question.options" :key="opt" :value="opt">{{ opt }}</option>
                </select>

                <div v-else-if="question.type === 'single_select'" class="space-y-2">
                  <label v-for="opt in question.options" :key="opt" class="flex items-center gap-2 text-sm text-gray-700">
                    <input type="radio" :name="question.name" :value="opt" v-model="formAnswers[question.name]" class="text-purple-600 focus:ring-purple-500" />
                    {{ opt }}
                  </label>
                </div>

                <div v-else-if="question.type === 'multi_select'" class="space-y-2">
                  <label v-for="opt in question.options" :key="opt" class="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" :value="opt" v-model="formAnswers[question.name]" class="rounded text-purple-600 focus:ring-purple-500" />
                    {{ opt }}
                  </label>
                </div>
              </div>
            </div>

            <p v-else class="text-gray-500 text-center py-8">
              No additional information required.
            </p>
          </div>

          <!-- Footer -->
          <footer class="flex justify-end gap-3 px-6 py-4 border-t shrink-0 bg-white/95">
            <button
              @click="$emit('close')"
              class="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
              :disabled="submitting"
            >
              Cancel
            </button>
            <button
              @click="handleSubmit"
              :disabled="submitting || (!isUnregistering && !isFormValid)"
              class="px-4 py-2 rounded-lg text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
              :class="isUnregistering ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'"
            >
              {{ submitting ? 'Processing…' : isUnregistering ? 'Unregister' : 'Submit Registration' }}
            </button>
          </footer>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { apiClient } from '@/utils/api'

const props = defineProps({
  eventId: {
    type: [String, Number],
    required: true
  },
  eventTitle: {
    type: String,
    default: ''
  },
  formId: {
    type: [String, Number],
    default: null
  },
  isUnregistering: {
    type: Boolean,
    default: false
  },
  closeOnBackdrop: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['close', 'submitted', 'unregistered'])

const loading = ref(false)
const submitting = ref(false)
const errorMsg = ref('')
const formQuestions = ref([])
const formAnswers = ref({})

const isFormValid = computed(() => {
  if (props.isUnregistering) return true
  if (formQuestions.value.length === 0) return true

  return formQuestions.value.every(q => {
    if (!q.required) return true
    const answer = formAnswers.value[q.name]
    if (q.type === 'multi_select') return Array.isArray(answer) && answer.length > 0
    return !!answer && answer.trim().length > 0
  })
})

onMounted(async () => {
  window.addEventListener('keydown', onEsc)

  if (!props.isUnregistering && props.formId) {
    await loadForm()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onEsc)
})

const onEsc = (e) => {
  if (e.key === 'Escape' && !submitting.value) {
    emit('close')
  }
}

async function loadForm() {
  loading.value = true
  errorMsg.value = ''

  try {
    const response = await apiClient.get(`/forms/${props.formId}`)
    formQuestions.value = response.fields || []

    // Initialize answers object
    formQuestions.value.forEach((q) => {
      formAnswers.value[q.name] = q.type === 'multi_select' ? [] : ''
    })
  } catch (e) {
    console.error('Failed to load form:', e)
    errorMsg.value = e?.message || 'Failed to load registration form'
  } finally {
    loading.value = false
  }
}

async function handleSubmit() {
  if (props.isUnregistering) {
    await handleUnregister()
  } else {
    await handleRegister()
  }
}

async function handleRegister() {
  if (!isFormValid.value) return

  submitting.value = true
  errorMsg.value = ''

  try {
    let responseId = null

    // Submit form if there are questions
    if (props.formId && formQuestions.value.length > 0) {
      const submission = await apiClient.post(`/forms/${props.formId}/submissions`, {
        answers: formAnswers.value
      })
      responseId = submission.submissionId || submission._id
    }

    // Register for the event
    await apiClient.post('/beneficiary/events/registration', {
      eventID: props.eventId,
      ...(responseId && { response_id: responseId })
    })

    emit('submitted')
    emit('close')
  } catch (e) {
    console.error('Failed to register:', e)
    errorMsg.value = e?.message || 'Failed to complete registration'
  } finally {
    submitting.value = false
  }
}

async function handleUnregister() {
  submitting.value = true
  errorMsg.value = ''

  try {
    await apiClient.delete('/beneficiary/events/unregistration', {
      eventID: props.eventId
    })

    emit('unregistered')
    emit('close')
  } catch (e) {
    console.error('Failed to unregister:', e)
    errorMsg.value = e?.message || 'Failed to unregister'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
textarea {
  resize: vertical;
}
</style>
