<template>
    <div class="fixed inset-0 flex justify-center items-start sm:items-center p-4 z-52" @click="!processing && close()">
        <div class=" bg-white rounded-2xl shadow-xl w-full max-w-md sm:max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto" @click.stop>
            <button class="absolute top right-3 text-gray-500 hover:text-gray-700 text-2xl"
                    @click="!processing && $emit('close')"
                    :disabled="processing"
                    aria-label="Close">×</button>
            
            <!-- Form -->
            <div class="space-y-4 overflow-y-auto pr-0 max-h-[80vh] md:pr-2 hide-scrollbar">
                <div class="flex items-center justify-between">
                    <h1 class="text-2xl font-bold text-purple-700">{{ isNew ? 'New Event Form' : 'Edit Event Form' }}</h1>
                    <button type="button" @click="clearForm" class="flex items-center gap-1 bg-purple-100 hover:bg-purple-200 text-gray-700 px-3 py-1 rounded-md text-sm font-medium">
                      Clear</button>
                </div>
                <p class="text-sm text-red-400">* All fields are required unless stated otherwise.</p>
                <hr />

                <form @submit.prevent="submitForm" class="space-y-4 px-2">
                    <div ref="eventNameField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Event Name <span class="text-red-400">*</span></label>
                        <input 
                            v-model="form.event_name" 
                            type="text" 
                            :maxlength="MAX_TITLE_LENGTH"
                            class="input border-0 border-b-1 border-gray-400 w-full px-1 py-1 bg-transparent focus:outline-none "
                        />
                        <span :class="title_counter >= MAX_TITLE_LENGTH ? 'text-xs text-red-500 font-semibold block mt-1' : 'text-xs text-gray-500 block mt-1'">
                            {{ title_counter }}/{{ MAX_TITLE_LENGTH }} Characters
                        </span>
                        <p v-if="errors.event_name" class="text-red-500 text-sm mt-1">{{ errors.event_name }}</p>
                    </div>

                    <div ref="subheaderField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Subheader <span class="text-red-400">*</span></label>
                        <input v-model="form.subheader" type="text" class="input border-0 border-b-1 border-gray-400 w-full px-1 py-1 bg-transparent focus:outline-none"/>
                        <p v-if="errors.subheader" class="text-red-500 text-sm mt-1">{{ errors.subheader }}</p>
                    </div>

                    <div ref="startDateTimeField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Start Date / Time <span class="text-red-400">*</span></label>
                        <div class="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                            <input 
                              v-model="form.start_date"
                              type="date"
                              @click="($event) => $event.target.showPicker()"
                              class="input w-full sm:flex-1 border border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-purple-400"/>
                            <input
                              v-model="form.start_time"
                              type="time"
                              @click="($event) => $event.target.showPicker()"
                              class="input w-full sm:flex-1 border border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-purple-400"/>
                        </div>
                        <p v-if="errors.startDateTime" class="text-red-500 text-sm mt-1">{{ errors.startDateTime }}</p>
                    </div>
                    

                    <div ref="endDateTimeField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                      <label class="block font-semibold mb-1">End Date / Time <span class="text-red-400">*</span></label>
                      <div class="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                          <input 
                            v-model="form.end_date"
                            type="date"
                            @click="($event) => $event.target.showPicker()"
                            class="input w-full sm:flex-1 border border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-purple-400" />
                          <input
                            v-model="form.end_time" 
                            type="time" 
                            @click="($event) => $event.target.showPicker()"
                            class="input w-full sm:flex-1 border border-gray-400 rounded px-2 py-1 focus:outline-none focus:border-purple-400" />
                      </div>
                      <p v-if="errors.endDateTime" class="text-red-500 text-sm mt-1">{{ errors.endDateTime }}</p>
                    </div>

                    <div ref="locationField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Location <span class="text-red-400">*</span></label>
                        <input 
                            v-model="form.location" 
                            type="text" 
                            :maxlength="MAX_LOCATION_LENGTH"
                            class="input border-0 border-b-1 border-gray-400 w-full px-1 py-1 bg-transparent focus:outline-none" 
                        />
                        <span :class="location_counter >= MAX_LOCATION_LENGTH ? 'text-xs text-red-500 font-semibold block mt-1' : 'text-xs text-gray-500 block mt-1'">
                            {{ location_counter }}/{{ MAX_LOCATION_LENGTH }} Characters
                        </span>
                        <p v-if="errors.location" class="text-red-500 text-sm mt-1">{{ errors.location }}</p>
                    </div>

                    <div ref="descriptionField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <div class="flex items-center justify-between gap-2 mb-1">
                            <label class="block font-semibold">Description <span class="text-red-400">*</span></label>
                            <div class="flex items-center gap-2 text-sm shrink-0">
                                <button
                                    type="button"
                                    :disabled="!form.description.trim() || rewriting"
                                    @click="rewriteDescription"
                                    class="font-medium text-purple-600 hover:text-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    {{ rewriting ? 'Rewriting…' : '✨ Rewrite with AI' }}
                                </button>
                                <button v-if="rewriteStash !== null" type="button" @click="undoRewrite" class="text-gray-500 hover:text-gray-700 underline">
                                    Undo
                                </button>
                            </div>
                        </div>
                        <textarea v-model="form.description" class="textarea w-full resize-y border border-gray-400 rounded px-2 py-1" ></textarea>
                        <p v-if="errors.description" class="text-red-500 text-sm mt-1">{{ errors.description }}</p>
                        <p v-if="rewriteError" class="text-red-500 text-sm mt-1">{{ rewriteError }}</p>

                        <button
                            type="button"
                            :disabled="!form.description.trim() || autofilling"
                            @click="autofillDetails"
                            class="mt-2 text-sm font-medium text-purple-600 hover:text-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {{ autofilling ? 'Filling in…' : '🪄 Fill in details with AI' }}
                        </button>
                        <p class="text-xs text-gray-400 mt-0.5">Only fills fields that are still empty — won't overwrite what you've already set.</p>
                        <p v-if="autofillError" class="text-red-500 text-sm mt-1">{{ autofillError }}</p>
                      </div>

                    <div class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Event Category <span class="text-xs font-normal text-gray-400">(optional — sharpens "Generate tasks with AI" on the Logistics tab)</span></label>
                        <div class="relative" ref="categoryDropdownRoot">
                            <button
                                type="button"
                                @click="categoryOpen = !categoryOpen"
                                class="w-full flex items-center justify-between gap-2 border border-gray-400 rounded-lg px-2 py-1.5 bg-white hover:border-purple-400 focus:outline-none focus:border-purple-400 transition-colors text-left"
                            >
                                <span :class="form.category ? 'text-gray-900' : 'text-gray-500'">{{ categoryLabel }}</span>
                                <svg class="w-4 h-4 text-gray-400 shrink-0" :class="categoryOpen ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor">
                                    <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clip-rule="evenodd" />
                                </svg>
                            </button>

                            <div v-if="categoryOpen" class="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                                <button
                                    v-for="opt in CATEGORY_OPTIONS"
                                    :key="opt.value"
                                    type="button"
                                    @click="form.category = opt.value; categoryOpen = false"
                                    class="w-full text-left px-3 py-2 text-sm hover:bg-purple-50"
                                    :class="form.category === opt.value ? 'bg-purple-50 text-purple-700 font-medium' : 'text-gray-700'"
                                >{{ opt.label }}</button>
                            </div>
                        </div>
                    </div>

                    <div class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Interest Tags <span class="text-xs font-normal text-gray-400">(optional — sorts this event higher for beneficiaries with matching interests)</span></label>
                        <div class="flex flex-wrap gap-2">
                            <button
                                v-for="opt in INTEREST_TAG_OPTIONS"
                                :key="opt.value"
                                type="button"
                                @click="toggleInterestTag(opt.value)"
                                class="text-xs font-medium px-2.5 py-1 rounded-full border transition-colors"
                                :class="form.interest_tags.includes(opt.value)
                                    ? 'bg-purple-600 text-white border-purple-600'
                                    : 'bg-white text-gray-600 border-gray-300 hover:border-purple-400'"
                            >{{ opt.label }}</button>
                        </div>
                    </div>

                    <div ref="posterField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Poster <span v-if="isNew" class="text-red-400">*</span></label>
                        <span class="block text-sm text-gray-500 mb-2">PNG up to 3MB.</span>

                        <!-- Inner box -->
                        <div class="flex items-center justify-between px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                            <span class="text-sm text-neutral-500 truncate max-w-[70%]">
                                {{ form.poster?.name || (form.posterPreview && !props.isNew ? 'Current poster' : 'No file chosen') }}
                            </span>
                            <label for="posterInput" class="cursor-pointer px-2 py-1 border border-gray-300 rounded text-xs text-neutral-600 hover:bg-gray-100">
                              Upload
                            </label>
                        </div>
                        <input id="posterInput" type="file" accept="image/png" @change="handleFileUpload" class="hidden"/>
                        <p v-if="errors.posterImage" class="text-red-500 text-sm mt-1">{{ errors.posterImage }}</p>
                    </div>

                    <div ref="maxNumField" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Maximum Number of Sign Ups <span class="text-red-400">*</span></label>
                        <input v-model.number="form.max_num" type="number" class="input border border-gray-400 rounded px-2 py-1 w-full"  />
                        <p v-if="errors.max_num" class="text-red-500 text-sm mt-1">{{ errors.max_num }}</p>
                    </div>

                    <div class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto group hover:border-purple-400 focus-within:border-purple-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-purple-400 transition-shadow duration-200">
                        <label class="block font-semibold mb-1">Volunteers Needed <span class="text-xs font-normal text-gray-400">(optional, 0 = not looking for volunteers)</span></label>
                        <input v-model.number="form.max_volunteers" type="number" min="0" class="input border border-gray-400 rounded px-2 py-1 w-full" />
                    </div>

                    <div v-if="form.max_volunteers > 0" class="border border-gray-400 rounded-lg p-4 w-full max-w-md mx-auto space-y-3">
                        <p class="text-xs text-gray-500">Used by the AI role-match score to rank volunteers for this event. Leave blank to accept anyone.</p>
                        <button
                            type="button"
                            :disabled="!form.description.trim() || autofilling"
                            @click="autofillDetails"
                            class="text-sm font-medium text-purple-600 hover:text-purple-700 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {{ autofilling ? 'Suggesting…' : '✨ Suggest skills & languages with AI' }}
                        </button>
                        <p v-if="autofillError" class="text-red-500 text-sm">{{ autofillError }}</p>
                        <div>
                            <label class="block font-semibold mb-1 text-sm">Skills Needed</label>
                            <div class="flex flex-wrap gap-2 mb-2">
                                <span v-for="(s, i) in form.skills_needed" :key="i" class="inline-flex items-center gap-1 bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                                    {{ s }}
                                    <button type="button" @click="form.skills_needed.splice(i, 1)" class="hover:text-red-500">×</button>
                                </span>
                            </div>
                            <input v-model="skillNeededInput" type="text" placeholder="e.g. First Aid" class="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                @keydown.enter.prevent="addNeededTag('skills_needed')" @keydown.188.prevent="addNeededTag('skills_needed')" />
                        </div>
                        <div>
                            <label class="block font-semibold mb-1 text-sm">Languages Needed</label>
                            <div class="flex flex-wrap gap-2 mb-2">
                                <span v-for="(l, i) in form.languages_needed" :key="i" class="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                                    {{ l }}
                                    <button type="button" @click="form.languages_needed.splice(i, 1)" class="hover:text-red-500">×</button>
                                </span>
                            </div>
                            <input v-model="langNeededInput" type="text" placeholder="e.g. Mandarin" class="w-full border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                @keydown.enter.prevent="addNeededTag('languages_needed')" @keydown.188.prevent="addNeededTag('languages_needed')" />
                        </div>
                    </div>
                    <hr />

                    <div class="flex justify-end">
                      <InteractiveHoverButton
                        type="submit"
                        :text="processing ? (isNew ? 'Creating…' : 'Saving…') : (isNew ? 'Create Event' : 'Save Edits')"
                        class="self-end disabled:opacity-50 disabled:cursor-not-allowed"
                        :disabled="processing"
                      />
                    </div>
                  </form>
            </div>

            <!-- Preview -->
            <div class="bg-gray-50 rounded-xl p-4 overflow-y-auto max-h-[80vh] mt-4 md:mt-0">
                <div class="bg-white rounded-2xl shadow p-6 max-w-md mx-auto">
                    <span class="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 mb-3">
                        <span
                            class="h-2.5 w-2.5 rounded-full transition-colors duration-700 ease-in-out"
                            :class="previewIsPublished ? 'bg-green-500' : 'bg-amber-400'"
                        ></span>
                        {{ previewIsPublished ? 'Published' : 'Recruiting — not visible to beneficiaries yet' }}
                    </span>
                    <div class="relative mb-4">
                        <div class="h-56 w-full bg-neutral-100 flex items-center justify-center text-neutral-400 rounded-lg overflow-hidden">
                            <img v-if="form.posterPreview" :src="form.posterPreview" alt="event poster" class="w-full h-full object-cover"/>
                            <span v-else>event poster</span>
                        </div>
                    </div>
                    <div class="mb-2">
                        <div class="flex items-start justify-between">
                            <h2 class="text-2xl font-semibold leading-tight text-neutral-900 break-words overflow-hidden">
                            {{ form.event_name || '<Event Name>' }}
                            </h2>
                            <button class="text-gray-400 transition ml-2 shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
                                stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
                                <path stroke-linecap="round" stroke-linejoin="round"
                                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                            </svg>
                            </button>
                        </div>
                        <p class="text-neutral-500 mt-1 break-words overflow-hidden">{{ form.subheader || '<Subheader>' }}</p>
                    </div>

                    <ul class="mt-4 space-y-2 text-neutral-700 text-sm">
                        <li class="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-neutral-500">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 8.25h18M4.5 21h15A1.5 1.5 0 0021 19.5v-11.25A1.5 1.5 0 0019.5 6.75H4.5A1.5 1.5 0 003 8.25v11.25A1.5 1.5 0 004.5 21z" /></svg>
                            <span>{{ formattedStartDate || '<DD/MM/YYYY>' }} - {{ formattedEndDate || '<DD/MM/YYYY>' }}</span>
                        </li>

                        <li class="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-neutral-500">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            <span>{{ formattedStartTime || '<hh:mm>' }} - {{ formattedEndTime || '<hh:mm>' }}</span>
                        </li>

                        <li class="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 min-w-4 min-h-4 text-neutral-500" preserveAspectRatio="xMidYMid meet">
                            <path d="M19.5 10.5c0 7.5-7.5 10.5-7.5 10.5S4.5 18 4.5 10.5a7.5 7.5 0 1 1 15 0z"/>
                            <circle cx="12" cy="10.5" r="2.25"/></svg>
                            <span class="break-words overflow-hidden">{{ form.location || '<Location>' }}</span>
                        </li>

                        <li class="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4 text-neutral-500 flex-shrink-0">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14.75a8.25 8.25 0 00-8.25 8.25h16.5a8.25 8.25 0 00-8.25-8.25z" />
                            </svg>
                            <span>Organised by: <span class="font-medium">{{displayName}}</span></span>
                            <button class="ml-auto px-2 py-1 rounded-md bg-purple-700 text-white text-sm whitespace-nowrap">+ Follow</button>
                        </li>
                        <li class="flex items-center gap-2 text-sm text-neutral-600 mt-1">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                    d="M17 20h5v-2a3 3 0 00-3-3h-2M9 20H4v-2a3 3 0 013-3h2m6-4a4 4 0 100-8 4 4 0 000 8zm-6 0a4 4 0 100-8 4 4 0 000 8z" />
                            </svg>
                            <span>{{ form.numSignups || 0 }} / {{ form.max_num || 100 }}</span>
                        </li>
                    </ul>

                    <div class="text-neutral-700 text-sm leading-relaxed mb-4">
                        <h3 class="mt-4 mb-2 font-semibold">About this event</h3>    
                        <div class="max-h-48 overflow-y-auto pr-2">
                            <p v-if="form.description" class="whitespace-pre-line break-words">
                            {{ form.description }}
                            </p>
                            <p v-else class="text-neutral-400">Description will appear here.</p>
                        </div>
                        <div class="flex items-center gap-3 mt-4 mb-2">
                            <CBD v-if="form.tag" :label="form.tag" class="text-xs" />
                        </div>                
                    </div>
                    <div class="flex justify-end mt-4 gap-2">
                        <button class="rounded-full border border-purple-700 bg-background p-2 px-6 text-center font-semibold">
                            Sign up for the event
                        </button>
                    </div>
                </div>      
            </div>
        </div>
    </div>

    <ConfirmUnregisterModal
    :visible="confirmVisible"
    :title="confirmTitle"
    :message="confirmMessage"
    :confirm-text="confirmButtonText"
    :cancel-text="cancelButtonText"
    :show-cancel-button="showCancelButton"
    @confirm="handleConfirm"
    @cancel="handleCancel"
    />
</template>

<script setup>
import { reactive, computed, onMounted, watch, ref, onBeforeUnmount } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useToast } from '@/composables/useToast';
import { apiClient } from '@/utils/api';
import CBD from '../Button/CBD.vue';
import ConfirmUnregisterModal from './ConfirmUnregisterModal.vue';
import InteractiveHoverButton from '../ui/interactive-hover-button/InteractiveHoverButton.vue';
import { ALL_INTEREST_TAGS } from '@/constants/interests';

const { loading: loadingUser, error: authError, displayName } = useAuth();
const { showSuccess, showError } = useToast();

const confirmVisible = ref(false)
const confirmTitle = ref('')
const confirmMessage = ref('')
const showCancelButton = ref(true)
const confirmButtonText = ref('Yes')
const cancelButtonText = ref('No')

let confirmResolve = null

function showAlert(message, title = 'Alert') {
  confirmTitle.value = title
  confirmMessage.value = message
  confirmButtonText.value = 'Ok'
  cancelButtonText.value = ''
  confirmVisible.value = true
  showCancelButton.value = false
  return new Promise((resolve) => {
    confirmResolve = () => resolve(true)
  })
}

function handleConfirm() {
  confirmVisible.value = false
  if (confirmResolve) confirmResolve(true)
}

function handleCancel() {
  confirmVisible.value = false
  if (confirmResolve) confirmResolve(false)
}

const emit = defineEmits(['close', 'created', 'customForm'])
const props = defineProps({
    visible: Boolean,
    isNew: { type: Boolean, default: true },
    eventData: { type: Object, default: null },
    closeOnEsc: { type: Boolean, default: true },
    organizer: { type: String, default: '' }
})

const form = reactive({
    event_name: '',
    subheader: '',
    start_date: '',
    start_time: '',
    end_date: '',
    end_time: '',
    location: '',
    category: '',
    description: '',
    //sign_up_link: '',
    poster: null,
    posterPreview: null,
    max_num: null,
    numSignups: 0,
    max_volunteers: 0,
    skills_needed: [],
    languages_needed: [],
    interest_tags: []
})

const skillNeededInput = ref('')
const langNeededInput = ref('')

const CATEGORY_OPTIONS = [
    { value: '', label: 'Not specified' },
    { value: 'distribution', label: 'Distribution of pre-loved items' },
    { value: 'wellness', label: 'Wellness (yoga / zumba / meditation)' },
    { value: 'skill_enhancement', label: 'Skill Enhancement (computer / language / financial literacy)' },
]
const categoryOpen = ref(false)
const categoryDropdownRoot = ref(null)
const categoryLabel = computed(() => CATEGORY_OPTIONS.find(o => o.value === form.category)?.label ?? 'Not specified')

const rewriting = ref(false)
const rewriteError = ref('')
const rewriteStash = ref(null)

const autofilling = ref(false)
const autofillError = ref('')

async function rewriteDescription() {
    rewriteError.value = ''
    rewriting.value = true
    try {
        const json = await apiClient.post('/operator/events/rewrite-description', {
            title: form.event_name,
            description: form.description,
            category: form.category,
        })
        rewriteStash.value = form.description
        form.description = json.description
    } catch {
        rewriteError.value = "Couldn't rewrite, try again"
    } finally {
        rewriting.value = false
    }
}

function undoRewrite() {
    if (rewriteStash.value === null) return
    form.description = rewriteStash.value
    rewriteStash.value = null
}

async function autofillDetails() {
    autofillError.value = ''
    autofilling.value = true
    try {
        const json = await apiClient.post('/operator/events/autofill-details', {
            description: form.description,
        })
        if (!form.event_name.trim() && json.title) form.event_name = json.title
        if (!form.subheader.trim() && json.subheader) form.subheader = json.subheader
        if (!form.category && json.category) form.category = json.category
        if (form.interest_tags.length === 0 && json.interest_tags?.length) form.interest_tags = json.interest_tags
        if (form.skills_needed.length === 0 && json.skills_needed?.length) form.skills_needed = json.skills_needed
        if (form.languages_needed.length === 0 && json.languages_needed?.length) form.languages_needed = json.languages_needed
    } catch {
        autofillError.value = "Couldn't fill in details, try again"
    } finally {
        autofilling.value = false
    }
}
function onCategoryClickOutside(e) {
    if (categoryOpen.value && categoryDropdownRoot.value && !categoryDropdownRoot.value.contains(e.target)) {
        categoryOpen.value = false
    }
}
onMounted(() => document.addEventListener('mousedown', onCategoryClickOutside))
onBeforeUnmount(() => document.removeEventListener('mousedown', onCategoryClickOutside))

const INTEREST_TAG_OPTIONS = ALL_INTEREST_TAGS
function toggleInterestTag(value) {
    const i = form.interest_tags.indexOf(value)
    if (i === -1) form.interest_tags.push(value)
    else form.interest_tags.splice(i, 1)
}

function addNeededTag(field) {
  const input = field === 'skills_needed' ? skillNeededInput : langNeededInput
  const val = input.value.trim().replace(/,$/, '')
  if (val && !form[field].includes(val)) form[field].push(val)
  input.value = ''
}


onMounted(async () => {
    if (!props.isNew && props.eventData) {
        Object.assign(form, props.eventData)
    }
    await getClubCBD();
})

watch(
  () => props.eventData,
  (newData) => {
    if (!props.isNew && newData) {
      // Convert UTC timestamps back to local time for editing
      let startDate = '', startTime = '', endDate = '', endTime = '';

      if (newData.start_ts) {
        const start = new Date(newData.start_ts);
        const pad = (n) => String(n).padStart(2, '0');
        startDate = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
        startTime = `${pad(start.getHours())}:${pad(start.getMinutes())}`;
      }

      if (newData.end_ts) {
        const end = new Date(newData.end_ts);
        const pad = (n) => String(n).padStart(2, '0');
        endDate = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
        endTime = `${pad(end.getHours())}:${pad(end.getMinutes())}`;
      }

      Object.assign(form, {
        event_name: newData.title || '',
        subheader: newData.subheader || '',
        description: newData.description || '',
        location: newData.location || '',
        category: newData.category || '',
        start_date: startDate,
        start_time: startTime,
        end_date: endDate,
        end_time: endTime,
        posterPreview: newData.poster || null,
        max_num: newData.max_signups || 0,
        max_volunteers: newData.max_volunteers || 0,
        skills_needed: newData.skills_needed || [],
        languages_needed: newData.languages_needed || [],
        interest_tags: newData.interest_tags || [],
      });
      rewriteStash.value = null
      rewriteError.value = ''
    }
  },
  { immediate: true }
);

function handleFileUpload(event) {
    const file = event.target.files[0]
    if (file) {
        form.poster = file
        form.posterPreview = URL.createObjectURL(file)
    }
}

const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

const formatTime = (time) => {
  if (!time) return ''
  const d = new Date(`1970-01-01T${time}`)
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function handleDateClick(event) {
  try {
    event.target.showPicker();
  } catch (error) {
    console.log('showPicker() not supported, using default behavior');
  }
}

function handleTimeClick(event) {
  try {
    event.target.showPicker();
  } catch (error) {
    console.log('showPicker() not supported, using default behavior');
  }
}

const formattedStartDate = computed(() => formatDate(form.start_date))
const formattedEndDate   = computed(() => formatDate(form.end_date))
const formattedStartTime = computed(() => formatTime(form.start_time))
const formattedEndTime   = computed(() => formatTime(form.end_time))

const previewIsPublished = computed(() => !props.isNew && !!props.eventData?.is_published);

const title_counter = computed(() => form.event_name.length);
const location_counter = computed(() => form.location.length);

function clearForm() {
    form.event_name = ''
    form.subheader = ''
    form.start_date = ''
    form.start_time = ''
    form.end_date = ''
    form.end_time = ''
    form.location = ''
    form.category = ''
    form.description = ''
    form.poster = null
    form.posterPreview = null
    form.max_num = null
    form.max_volunteers = 0
    form.skills_needed = []
    form.languages_needed = []
    form.interest_tags = []
    // Remove event_id if it exists (important when switching from edit to create mode)
    delete form.event_id
    rewriteStash.value = null
    rewriteError.value = ''
    autofillError.value = ''
    Object.keys(errors).forEach((key) => (errors[key] = ''));
    const fileInput = document.querySelector('input[type="file"]')
    if (fileInput) {fileInput.value = ''}
}

const endDateTimeField = ref(null)
const startDateTimeField = ref(null)
const posterField = ref(null)
const eventNameField = ref(null)
const subheaderField = ref(null)
const locationField = ref(null)
const descriptionField = ref(null)
const maxNumField = ref(null)
const allowEsc = computed(() => props.closeOnEsc && !processing.value);

function close() {
  processing.value = false;
  emit('close') 
}

function trapEsc(e) { if (e.key === 'Escape' && allowEsc.value) close() }
onMounted(() => document.addEventListener('keydown', trapEsc))
onBeforeUnmount(() => document.removeEventListener('keydown', trapEsc))

const processing = ref(false)

const MAX_TITLE_LENGTH = 40;
const MAX_LOCATION_LENGTH = 40;

const errors = reactive({
  event_name: '',
  subheader: '',
  startDateTime: '',
  endDateTime: '',
  location: '',
  description: '',
  posterImage: '',
  max_num: ''
});


async function submitForm() {
  if (processing.value) return; // Prevent double clicks

  Object.keys(errors).forEach((key) => (errors[key] = ''));

  const start = new Date(`${form.start_date}T${form.start_time}`);
  const end = new Date(`${form.end_date}T${form.end_time}`);
  const now = new Date();

  if (!form.event_name.trim()) errors.event_name = 'Event name cannot be empty.';
  if (!form.subheader.trim()) errors.subheader = 'Subheader cannot be empty.';
  if (!form.start_date || !form.start_time) errors.startDateTime = 'Please select both start date and time.';
  if (!form.end_date || !form.end_time) errors.endDateTime = 'Please select both end date and time.';
  if (!form.location.trim()) errors.location = 'Location cannot be empty.';
  if (!form.description.trim()) errors.description = 'Description cannot be empty.';
  if (!form.max_num || form.max_num <= 0) {
    errors.max_num = 'The maximum number of participants must be greater than 0.';
  } else if (form.max_num >= 900000000) {
    errors.max_num = 'The maximum number of participants must be less than 900,000,000.';
  }
  // if (!form.poster) errors.posterImage = 'Please upload a poster.';
  
  if (props.isNew && !form.poster) {
    errors.posterImage = 'Please upload a poster.';
  }

  if (form.start_date && form.start_time && start < now) {
    errors.startDateTime = 'Start date/time cannot be in the past.';
  }

  if (form.start_date && form.start_time && form.end_date && form.end_time && end < start) {
    errors.endDateTime = 'End date/time cannot be earlier than the start date/time.';
  }

  if (form.poster instanceof File) {
    if (form.poster.type !== 'image/png') {
      errors.posterImage = 'Poster must be a PNG image.';
    }
    
    const maxSizeMB = 3;
    if (form.poster.size / 1024 / 1024 > maxSizeMB) {
      errors.posterImage = 'Poster size cannot exceed 3 MB.';
    }
  }

  console.log('Debug validation:');
console.log('props.isNew:', props.isNew);
console.log('form.poster:', form.poster);
console.log('form.posterPreview:', form.posterPreview);
console.log('errors object:', errors);
    const hasErrors = Object.values(errors).some((msg) => msg);
  if (hasErrors) {
  const fieldMap = [
    { ref: eventNameField, key: 'event_name' },
    { ref: subheaderField, key: 'subheader' },
    { ref: startDateTimeField, key: 'startDateTime' },
    { ref: endDateTimeField, key: 'endDateTime' },
    { ref: locationField, key: 'location' },
    { ref: descriptionField, key: 'description' },
    { ref: posterField, key: 'posterImage' },
    { ref: maxNumField, key: 'max_num' }
  ];
  const firstError = fieldMap.find(f => errors[f.key]);
  if (firstError?.ref?.value) {
    firstError.ref.value.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
    return; 
  }

  processing.value = true;

  // Convert local time to UTC ISO string for storage
  const start_ts = start.toISOString();
  const end_ts = end.toISOString();

  try {
    const payload = new FormData();
    payload.append('title', form.event_name);
    payload.append('subheader', form.subheader);
    payload.append('description', form.description);
    payload.append('location', form.location);
    payload.append('category', form.category || '');
    payload.append('start_ts', start_ts);
    payload.append('end_ts', end_ts);
    payload.append('max_signups', form.max_num || 100);
    payload.append('signup_link', form.signup_link || '');
    payload.append('max_volunteers', form.max_volunteers || 0);
    payload.append('skills_needed', JSON.stringify(form.skills_needed || []));
    payload.append('languages_needed', JSON.stringify(form.languages_needed || []));
    payload.append('interest_tags', JSON.stringify(form.interest_tags || []));

    if (form.poster instanceof File) {
      payload.append('file', form.poster);
    }

    // IMPORTANT: Do NOT send event_id when creating a new event
    // The database will auto-generate it

    let res;
    let message = '';
    let eventId = null;

    if (props.isNew) {
    res = await apiClient.post('/operator/events/create', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    message = 'Event created — open for volunteer sign-ups now. Publish it from the event page once it\'s ready for beneficiaries.';
    eventId = res.data?.event_id || res.event_id;
    } else {
    eventId = props.eventData?.event_id;
    res = await apiClient.patch(`/operator/events/${eventId}`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    message = 'Event updated successfully!';
    }

    showSuccess(message);

    setTimeout(async () => {

      if (eventId) {
        const { useEventStore } = await import('@/stores/useEventStore');
        const store = useEventStore();

        try {
          const res2 = await apiClient.get(`/operator/events/eventID?event_id=${eventId}`);

          let raw = res2?.data || res2;

          if (Array.isArray(raw)) {
            raw = raw[0];
          }

          if (!raw || (typeof raw === 'object' && Object.keys(raw).length === 0)) {
            console.error('NewEventForm: No event data in response!');
            emit('created', { message, eventId });
            return;
          }

          console.log('NewEventForm: Raw event object:', raw);
          console.log('NewEventForm: Raw event_id:', raw.event_id, 'Raw id:', raw.id);

          const normalizedEvent = {
            event_id: raw?.event_id || eventId,
            title: raw?.title || '',
            subheader: raw?.subheader || '',
            description: raw?.description || '',
            location: raw?.location || '',
            category: raw?.category || '',
            start_ts: raw?.start_ts || '',
            end_ts: raw?.end_ts || '',
            poster: raw?.poster || '',
            max_signups: raw?.max_signups || 0,
            num_signups: raw?.num_signups || 0,
            num_favourites: raw?.num_favourites || 0,
            signup_link: raw?.signup_link || null,
            max_volunteers: raw?.max_volunteers || 0,
            skills_needed: raw?.skills_needed || [],
            languages_needed: raw?.languages_needed || [],
            interest_tags: raw?.interest_tags || [],
          };

          console.log('NewEventForm: Setting normalized event:', normalizedEvent);
          store.setEvent(normalizedEvent);

          emit('created', { message, eventId });
          emit('customForm', normalizedEvent);
        } catch (e) {
          console.error('Error fetching updated event:', e);
          emit('created', { message, eventId });
        }
      } else {
        emit('created', { message, eventId });
      }
      emit('close')
    }, 2000);

  } catch (e) {
    console.error('Error submitting event:', e);
    showError(e?.message || 'Failed to publish event');
    processing.value = false;
  }
}

async function getClubCBD() {
  try {
    const res = await apiClient.get('/operator/profile');
    const club = Array.isArray(res) ? res[0] : res;

    if (club?.cbd) {
      form.tag = club.cbd;
      console.log('Loaded club CBD:', club.cbd);
    } else {
      console.warn('No CBD tag found in /operator/profile response:', res);
    }
  } catch (e) {
    console.error('Error fetching club CBD:', e);
  }
}
</script>

<style scoped>
div input[type="date"],
input[type="time"] {
  cursor: pointer !important;
}
div input[type="date"]::-webkit-calendar-picker-indicator,
input[type="time"]::-webkit-calendar-picker-indicator {
  cursor: pointer;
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