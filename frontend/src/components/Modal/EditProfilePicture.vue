<!-- components/Modal/EditProfilePicture.vue -->
<template>
  <div class="fixed inset-0 z-[110]"
  @click="closeOnBackdrop && handleClose() && !processing">
    <!-- backdrop -->
    <div class="fixed inset-0 bg-black/40" />

    <!-- dialog -->
    <div
      class="fixed inset-0 flex items-center justify-center p-4"
      role="dialog" aria-modal="true" aria-labelledby="avatar-title"      
    >
      <div class="w-full max-w-md rounded-2xl bg-white shadow-xl relative"
      @click.stop>
        <div class="p-6">
          <h2 id="avatar-title" class="text-lg font-semibold mb-4">Update profile picture</h2>

          <!-- preview -->
          <div class="flex flex-col items-center gap-3">
            <img
              :src="preview || initialSrc"
              class="h-40 w-40 rounded-full object-cover border"
              alt="Avatar preview"
            />

            <!-- file input (hidden) + label as button -->
            <input
              ref="fileInput"
              type="file"
              class="hidden"
              accept="image/png"
              @change="onFileChange"
            />
            <button
              type="button"
              class="px-3 py-2 text-sm rounded-md border border-neutral-300 hover:bg-neutral-50"
              @click="fileInput?.click()"
            >
              Choose image
            </button>

            <!-- drag & drop area (optional but nice) -->
            <div
              class="w-full mt-2 rounded-lg border-2 border-dashed border-neutral-300 p-4 text-center text-xs text-neutral-600"
              @dragover.prevent
              @drop.prevent="onDrop"
            >
              Drag & drop an image here, or click “Choose image”
            </div>

            <!-- hint / error -->
            <p v-if="error" class="text-xs text-red-600">{{ error }}</p>
            <p class="text-xs text-neutral-500">PNG up to 3MB.</p>
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t px-6 py-3">
          <button
            class="px-3 py-2 rounded-md text-sm border border-neutral-300 hover:bg-neutral-50"
            @click="handleClose"
          >
            Cancel
          </button>
          <button
            class="px-3 py-2 rounded-md text-sm text-white bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 disabled:hover:bg-neutral-900 disabled:cursor-not-allowed"
            :disabled="!file"
            @click="save"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  </div>

</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useModalScrollLock } from '@/composables/useModalScrollLock'

const props = defineProps({
  initialSrc: { type: String, default: '' },
  closeOnBackdrop: { type: Boolean, default: true },
  closeOnEsc: { type: Boolean, default: true },
})

const emit = defineEmits(['close', 'save'])

const fileInput = ref(null)
const file = ref(null)
const preview = ref('')
const error = ref('')
const processing = ref(false)
const allowEsc = computed(() => props.closeOnEsc && !processing.value);

const isModalOpen = computed(() => true);
useModalScrollLock(isModalOpen);

function handleClose() { emit('close') }
function trapEsc(e) { if (e.key === 'Escape' && allowEsc.value) handleClose() }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))

function validate(f) {
  error.value = ''
  if (!f) return false
  const okType = f.type === 'image/png'
  const okSize = f.size <= 3 * 1024 * 1024 // 3MB
  if (!okType) {
    error.value = 'Please select a PNG image.'
    return false
  }
  if (!okSize) {
    error.value = 'Image must be 3MB or smaller.'
    return false
  }
  return true
}

function onFileChange(e) {
  const f = e.target.files?.[0]
  if (!validate(f)) { file.value = null; preview.value = ''; return }
  file.value = f
  preview.value = URL.createObjectURL(f)
}

function onDrop(e) {
  const f = e.dataTransfer.files?.[0]
  error.value = ''
  if (!validate(f)) { file.value = null; preview.value = ''; return }
  file.value = f
  preview.value = URL.createObjectURL(f)
}

function save() {
  if (!file.value) return
  processing.value = true
  emit('save', file.value, preview.value) // parent can upload + update avatar
}
</script>