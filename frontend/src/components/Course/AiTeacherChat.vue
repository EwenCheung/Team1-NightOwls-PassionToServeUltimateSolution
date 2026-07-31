<template>
  <div class="rounded-xl border bg-white flex flex-col md:h-full">
    <button
      type="button"
      class="flex items-center justify-between gap-2 px-4 py-3 text-left"
      @click="chat.expanded = !chat.expanded"
    >
      <span class="font-semibold text-gray-900 flex items-center gap-2">
        {{ chat.expanded ? t('aiTeacher.title') : t('aiTeacher.collapsedPrompt') }}
        <span v-if="chat.status === 'ready'" class="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
          {{ t('courseDetail.aiGenerated') }}
        </span>
      </span>
      <svg class="h-4 w-4 text-gray-400 shrink-0 transition-transform" :class="chat.expanded ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clip-rule="evenodd" />
      </svg>
    </button>

    <div v-if="chat.expanded" class="border-t px-4 py-3 flex flex-col flex-1 min-h-0">
      <div v-if="chat.status === 'loading'" class="text-sm text-gray-400 py-4">
        {{ t('courseDetail.checkingNotes') }}
      </div>

      <div v-else-if="chat.status === 'no_captions'" class="text-sm text-gray-500 py-4">
        {{ t('aiTeacher.noCaptions') }}
      </div>

      <div v-else-if="chat.status === 'fatal_error'" class="text-sm text-red-600 py-4">
        {{ t('aiTeacher.loadFailed') }}
      </div>

      <template v-else-if="chat.status === 'ready'">
        <ul class="flex-1 min-h-[160px] max-h-[360px] overflow-y-auto space-y-3 mb-3">
          <li v-for="(m, i) in chat.messages" :key="i" :class="m.role === 'assistant' ? 'text-left' : 'text-right'">
            <span v-if="m.role === 'assistant'" class="inline-block text-xs font-semibold text-purple-600 mb-1">
              {{ t('aiTeacher.title') }}{{ m.proactive ? t('aiTeacher.proactiveLabel') : '' }}
            </span>
            <p class="text-sm text-gray-700 whitespace-pre-wrap">{{ m.content }}</p>
          </li>
        </ul>

        <p v-if="chat.chatError" class="text-red-600 text-sm mb-2">
          {{ t('aiTeacher.chatError') }}
          <button type="button" class="underline" @click="chat.sendChat('question', { message: lastUserMessage })">
            {{ t('aiTeacher.retry') }}
          </button>
        </p>

        <form class="flex gap-2" @submit.prevent="chat.askQuestion()">
          <input
            v-model="chat.chatInput"
            :disabled="chat.chatPending"
            :placeholder="t('aiTeacher.askPlaceholder')"
            class="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            type="submit"
            :disabled="chat.chatPending"
            class="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-sm font-medium disabled:opacity-50 hover:bg-purple-700"
          >
            {{ t('aiTeacher.send') }}
          </button>
        </form>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({
  chat: { type: Object, required: true },
})
const chat = props.chat

const lastUserMessage = computed(() => {
  for (let i = chat.messages.length - 1; i >= 0; i--) {
    if (chat.messages[i].role === 'user') return chat.messages[i].content
  }
  return ''
})
</script>
