<template>
    <Teleport to="body">
        <div
        v-if="modelValue"
        class="fixed inset-0 z-52 flex items-end md:items-center justify-center"
        role="dialog"
        :aria-labelledby="titleId"
        aria-modal="true"
        @click="close"
        >

        <!-- modal -->
        <div class="relative w-full md:w-[1200px] max-h-[92dvh] md:max-h-[85vh]" @click.stop>
            <div class="bg-white rounded-t-2xl md:rounded-2xl shadow-xl flex flex-col min-h-0 max-h-[92dvh] md:max-h-[85vh] overflow-hidden">
            <!-- header -->
            <div class="px-4 py-3 md:px-4 border-b border-neutral-200 flex items-center gap-2 shrink-0">
                <h3 :id="titleId" class="text-base md:text-lg font-semibold flex-1 truncate">{{ title }}</h3>
                <button class="p-2 -mr-2" @click="close" aria-label="Close">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 md:w-6 md:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
                </button>
            </div>

            <!-- body -->
            <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                <div class="px-4 pt-3 pb-4">
                <!-- search -->
                <label class="block mb-3">
                    <span class="sr-only">Search</span>
                    <div class="relative">
                    <input
                        v-model="localQuery"
                        type="search"
                        placeholder="Search events…"
                        class="w-full rounded-lg border border-neutral-300 px-3 py-2 pr-9  hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200"
                        @input="$emit('search', localQuery)"
                    />
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
                        fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
                    >
                        <path stroke-linecap="round" stroke-linejoin="round"
                            d="M21 21l-4.35-4.35M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/>
                    </svg>
                    </div>
                </label>
                <!-- skeleton -->
                <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div v-for="i in 6" :key="'skeleton-'+i" class="animate-pulse">
                    <div class="aspect-[4/3] rounded-3xl bg-neutral-100"></div>
                    <div class="mt-2 h-3 w-3/4 rounded bg-neutral-100"></div>
                    <div class="mt-1 h-3 w-1/2 rounded bg-neutral-100"></div>
                    </div>
                </div>

                <!-- empty -->
                <div v-else-if="!filteredItems.length" class="text-center text-neutral-500 py-10">
                    No events found.
                </div>

                <!-- grid -->
                <div v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <EventCard
                    v-for="ev in filteredItems"
                    :key="ev.id ?? ev.event_id"
                    :event="ev"
                    :title="ev.title"
                    :subheader="ev.subheader"
                    :where="ev.where"
                    :tag="ev.tag"
                    :organizer="ev.organizer"
                    :poster="ev.poster"
                    :start="ev.start"
                    :end="ev.end"
                    :registered="ev.registered"

                    :numSignups="ev.numSignups"
                    :maxSignups="ev.maxSignups"
                    :isFavorite="ev.isFavorite"

                    @view="$emit('view', ev)"
                    @toggle-fav="$emit('toggle-fav', ev)"
                    @register="handleRegister(ev)"
                    />
                </div>
                </div>
            </div>
            </div>
        </div>

        <!-- Registration Form Modal -->
        <Transition name="fade-backdrop" appear>
            <div v-if="showRegFormModal" class="fixed inset-0 z-[110] bg-black/30"></div>
        </Transition>
        <RegistrationFormModal
            v-if="showRegFormModal && selectedEventForReg"
            :event-id="selectedEventForReg.id"
            :event-title="selectedEventForReg.title"
            :form-id="selectedEventForReg.formId"
            :is-unregistering="selectedEventForReg.registered"
            @close="closeRegistrationForm"
            @submitted="handleRegistrationSubmitted"
            @unregistered="handleUnregistered"
        />
        </div>
    </Teleport>
</template>

<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import EventCard from '@/components/Card/EventCard.vue'
import RegistrationFormModal from '@/components/Modal/RegistrationFormModal.vue'

const props = defineProps({
    modelValue: { type: Boolean, default: false },
    title:      { type: String,  default: '' },
    items:      { type: Array,   default: () => [] },
    loading:    { type: Boolean, default: false },
    query:      { type: String,  default: '' },
    closeOnEsc: { type: Boolean, default: true },
    hasOverlayModal: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'search', 'view', 'toggle-fav', 'register'])
const titleId = `events-pop-title-${Math.random().toString(36).slice(2, 8)}`
const localQuery = ref(props.query)
watch(() => props.query, (v) => { if (v !== localQuery.value) localQuery.value = v })

const showRegFormModal = ref(false)
const selectedEventForReg = ref(null)

const filteredItems = computed(() => {
    const q = (localQuery.value || '').trim().toLowerCase()
    if (!q) return Array.isArray(props.items) ? props.items : []
    return (props.items || []).filter(ev => {
        const s = [ev.title, ev.subheader, ev.where, ev.tag, ev.organizer]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        return s.includes(q)
    })
})

function close() {
    emit('update:modelValue', false)
}

function handleRegister(ev) {
    if (!ev) return
    
    if (ev.formId) {
        selectedEventForReg.value = ev
        showRegFormModal.value = true
    } 
    else {
        emit('register', ev)
    }
}

function closeRegistrationForm() {
    showRegFormModal.value = false
    selectedEventForReg.value = null
}

function handleRegistrationSubmitted() {
    if (selectedEventForReg.value) {
        selectedEventForReg.value.registered = true
        emit('register', selectedEventForReg.value)
    }
    closeRegistrationForm()
}

function handleUnregistered() {
    if (selectedEventForReg.value) {
        selectedEventForReg.value.registered = false
        emit('register', selectedEventForReg.value)
    }
    closeRegistrationForm()
}

function onEsc(e) {
    if (e.key === 'Escape' && props.closeOnEsc && !props.hasOverlayModal) close()
}

onMounted(() => document.addEventListener('keydown', onEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', onEsc))
</script>

<style scoped>
.fade-backdrop-enter-active,
.fade-backdrop-leave-active {
  transition: opacity 0.4s ease;
}

.fade-backdrop-enter-from,
.fade-backdrop-leave-to {
  opacity: 0;
}

.fade-backdrop-enter-to,
.fade-backdrop-leave-from {
  opacity: 1;
}
</style>