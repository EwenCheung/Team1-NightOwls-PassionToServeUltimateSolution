<template>
    <div class="fixed inset-0 flex justify-center items-start sm:items-center p-2 z-[99]" @click="close">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto" @click.stop>
            <button @click="$emit('close')" class="absolute top-2 right-4 text-gray-500 hover:text-gray-700 text-2xl">×</button>

            <!-- Form -->
            <div class="md:col-span-8 space-y-4 overflow-y-auto pr-0 max-h-[80vh] md:pr-2 hide-scrollbar p-2">
                <div class="flex items-center justify-between gap-2">
                    <h1 class="text-2xl font-bold text-purple-700">Custom Questions for {{ props.eventData?.title || '...' }}</h1>
                    <button
                        type="button"
                        :disabled="suggesting"
                        @click="suggestQuestions"
                        class="shrink-0 text-sm font-medium text-purple-600 hover:text-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {{ suggesting ? 'Suggesting…' : '✨ Suggest Questions with AI' }}
                    </button>
                </div>
                <p v-if="suggestError" class="text-red-500 text-sm">{{ suggestError }}</p>
                <form @submit.prevent="submitForm">
                <draggable v-model="questions" handle=".drag-handle" item-key="id" class="space-y-4">
                    <template #item="{ element: q, index }">
                        <div class="relative group flex flex-col gap-2">
                            <div class="flex items-center gap-2 ">
                                <div class="flex-1 border border-gray-300 rounded-xl p-6 bg-white shadow-sm group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                                    <div class="flex md:items-center justify-between mb-2 gap-4 md:flex-row flex-col">
                                        <div class="w-full">
                                        <input v-model="q.label" placeholder="Question" class="border-b bg-gray-100 w-full px-3 py-3 focus:outline-none hover:border-purple-400 focus:border-purple-400 duration-200"/>
                                            <p v-if="errors[q.id]?.label" class="text-red-500 text-sm mt-1">
                                            {{ errors[q.id].label }}
                                            </p>
                                        </div>
                                        <div class="flex flex-col align-items-start">
                                            <div class="text-gray-500 text-sm mb-1">Answer Type</div>
                                            <select v-model="q.type" @change="onTypeChange(q)" class="border rounded px-2 py-1 text-sm hover:border-purple-400 focus:border-purple-400 focus:outline-none transition-shadow duration-200 bg-white">
                                                <option value="text">Short Answer</option>
                                                <option value="single_select">Single Select</option>
                                                <option value="dropdown">Dropdown</option>
                                                <option value="multi_select">Multiple Select</option>
                                            </select>
                                        </div>
                                        <div v-if="q.type === 'text'" class="flex flex-col align-items-start">
                                            <div class="text-gray-500 text-sm mb-1">Max response length</div>
                                            <input v-model="q.maxLen" type="number" class="border rounded px-2 py-1 text-sm hover:border-purple-400 focus:border-purple-400 focus:outline-none transition-shadow duration-200">
                                                <p v-if="errors[q.id]?.maxLen" class="text-red-500 text-sm mt-1">
                                                {{ errors[q.id].maxLen }}
                                                </p>
                                        </div>
                                    </div>

                                    <input v-if="q.type === 'text'" type="text" disabled class="mt-2 w-full border-b px-2 py-1 bg-gray-50 text-gray-400 placeholder:text-xs" placeholder="Answer text"></input>

                                    <div v-else class="mt-2 space-y-2">
                                        <div class="flex items-center gap-2" v-for="(opt, oi) in q.options" :key="oi">
                                            <span class="text-gray-400 shrink-0">
                                                <svg v-if="q.type === 'multi_select'" class="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="14" height="14" rx="2"/></svg>
                                                <svg v-else class="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7"/></svg>
                                            </span>
                                            <input v-model="q.options[oi]" placeholder="Option text" class="flex-1 border-b bg-gray-50 px-2 py-1 text-sm focus:outline-none hover:border-purple-400 focus:border-purple-400 duration-200" />
                                            <button type="button" @click="removeOption(q, oi)" class="text-gray-400 hover:text-red-500 text-sm">×</button>
                                        </div>
                                        <button type="button" @click="addOption(q)" class="text-purple-600 hover:text-purple-700 text-sm font-medium">+ Add Option</button>
                                        <p v-if="errors[q.id]?.options" class="text-red-500 text-sm">{{ errors[q.id].options }}</p>
                                    </div>

                                    <div class="flex items-center gap-4 mt-2 justify-between w-full">
                                        <div></div>
                                        <div class="flex items-center gap-4">
                                            <button @click="removeQuestion(index)" type="button" class="text-red-600 hover:text-red-800 flex items-center gap-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-4h4m-4 0a1 1 0 00-1 1v1h6V4a1 1 0 00-1-1m-4 0h4" />
                                                </svg>
                                            </button>
                                            <span class="text-gray-400">|</span>
                                            <div class="flex items-center gap-2">
                                                <span class="text-gray-700 text-sm"> Required</span>
                                                <label class="relative inline-flex items-center cursor-pointer">
                                                    <input type="checkbox" v-model="q.required" class="sr-only peer" />
                                                    <div class="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-purple-600 transition-colors"></div>
                                                    <div class="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow transform peer-checked:translate-x-5 transition-transform"></div>
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="drag-handle flex items-center justify-center text-gray-800 hover:text-gray-600 cursor-grab" title="Drag to reorder">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M7 6a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm6 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm-6 6a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm6 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm-6 6a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm6 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0z"/>
                                    </svg>
                                </div>
                            </div>
                            <div v-if="index < questions.length - 1" class="opacity-0 group-hover:opacity-100 transition-opacity text-center mt-1">
                                <span class="text-gray-300 cursor-pointer hover:text-gray-500 text-sm font-medium" @click="addQuestionAt(index)">+ Add Question</span>
                            </div>
                        </div>
                    </template>
                </draggable>

                <button @click="addQuestion" type="button" class="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">+ Add Question</button>
                <hr class="my-4" />
                <button 
                type="submit" 
                class="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150"
                :disabled="saving"
                >
                <span v-if="saving">Saving…</span>
                <span v-else>Save Form</span>
                </button>
                </form>
            </div>
            <!-- Auto collected -->
            <div class="md:col-span-4 bg-gray-50 rounded-xl p-4 overflow-y-auto max-h-[80vh] mt-4 md:mt-0 border">
                <h3 class="text-lg font-semibold text-gray-700 mb-2">Automatically Collected</h3>
                <ul class="text-gray-600 space-y-1">
                    <li v-for="field in autoCollected" :key="field">{{ field }}</li>
                </ul>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, onBeforeUnmount, onMounted, watch} from "vue"
import draggable from "vuedraggable"
import { apiClient } from '@/utils/api';
import { useToast } from '@/composables/useToast';

const emit = defineEmits(["close", "submit", "saved"])
const { showSuccess, showError } = useToast();
const autoCollected = ["Name","Email","Telegram"]
const SELECT_TYPES = ['single_select', 'dropdown', 'multi_select']
const questions = ref([
    { id: 1, label: "", required: false, maxLen: 100, type: "text", options: [] },
])

const errors = reactive({})
const saving = ref(false)
const suggesting = ref(false)
const suggestError = ref('')

const props = defineProps({
    closeOnEsc: { type: Boolean, default: true },
    eventData: { type: Object, required: true }
})

function addQuestion() {
    questions.value.push({
        id: Date.now(),
        label: "",
        type: "text",
        required: false,
        maxLen: 100,
        options: [],
    })
}

function addQuestionAt(index) {
    questions.value.splice(index + 1, 0, {
        id: Date.now(),
        label: "",
        type: "text",
        required: false,
        maxLen: 100,
        options: [],
    })
}

function removeQuestion(index) {
    questions.value.splice(index, 1)
    delete errors[questions.value[index].id]
}

function onTypeChange(q) {
    if (SELECT_TYPES.includes(q.type) && (!q.options || q.options.length === 0)) {
        q.options = ['', '']
    }
}

function addOption(q) {
    if (!q.options) q.options = []
    q.options.push('')
}

function removeOption(q, index) {
    q.options.splice(index, 1)
}

async function suggestQuestions() {
    suggestError.value = ''
    suggesting.value = true
    try {
        const json = await apiClient.post('/operator/events/suggest-form-questions', {
            title: props.eventData?.title,
            description: props.eventData?.description,
            category: props.eventData?.category,
        })
        // Clear out any still-blank placeholder rows before appending suggestions,
        // so accepting AI suggestions doesn't leave an empty row dangling.
        questions.value = questions.value.filter((q) => q.label.trim())
        for (const q of json.questions || []) {
            questions.value.push({
                id: Date.now() + Math.random(),
                label: q.label,
                required: q.required,
                maxLen: q.maxLen,
                type: q.type || 'text',
                options: q.options || [],
            })
        }
    } catch {
        suggestError.value = "Couldn't suggest questions, try again"
    } finally {
        suggesting.value = false
    }
}

function close() { emit('close') }

function trapEsc(e) { if (e.key === 'Escape' && props.closeOnEsc) close() }
onMounted(() => {
    document.addEventListener('keydown', trapEsc)
})


onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))

function getFields(questions){
    const fields = []
    for(let item of questions){
        const field = {}
        field["name"] = item.label.toLowerCase().split(' ').join('_')
        field["label"] = item.label
        field["required"] = item.required
        field["maxLen"] = item.maxLen
        field["type"] = item.type
        if (SELECT_TYPES.includes(item.type)) {
            field["options"] = item.options.map((o) => o.trim()).filter(Boolean)
        }
        fields.push(field)
    }
    return fields
}

function validateQuestions() {
  let valid = true
  errors.value = {}

  questions.value.forEach((q) => {
    const key = q.id
    errors[key] = {}
    if (!q.label.trim()) {
      errors[key].label = "Question cannot be empty."
      valid = false
    }
    if (q.type === 'text' && (!q.maxLen || q.maxLen <= 0)) {
      errors[key].maxLen = "Max response length must be greater than 0."
      valid = false
    }
    if (SELECT_TYPES.includes(q.type) && (q.options || []).filter((o) => o.trim()).length < 2) {
      errors[key].options = "Add at least 2 options."
      valid = false
    }
  })
  return valid
}

async function submitForm() {
    if (!validateQuestions()) return
    if (saving.value) return
    saving.value = true

    try {
        const payload = {
        title: props.eventData.title,
        published: true,
        fields: getFields(questions.value),
        }

        const res = await apiClient.post(`/forms?event_id=${props.eventData.event_id}`, payload)
        const formID = res.id

        const payload2 = new FormData()
        payload2.append('form_id', formID)

        await apiClient.patch(`/operator/events/${props.eventData.event_id}`, payload2)

        showSuccess("Form saved successfully!");

        setTimeout(() => {
            emit("saved")
        }, 2000)
    } catch (e) {
        console.error('Failed to save form:', e);
        showError('Failed to save form');
    } finally {
        saving.value = false;
    }
}

</script>

<style scoped>
.drag-handle {
  cursor: grab;
}

.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

/* Hide scrollbar for IE, Edge and Firefox */
.hide-scrollbar {
  -ms-overflow-style: none;  /* IE and Edge */
  scrollbar-width: none;     /* Firefox */
}
</style>