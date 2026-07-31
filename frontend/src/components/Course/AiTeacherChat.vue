<template>
  <!-- Collapsed, desktop: a slim edge tab (VS Code sidebar-toggle style) —
       the video column reclaims the space since the grid track is `auto`. -->
  <button
    v-if="!chat.expanded"
    type="button"
    class="hidden md:flex flex-col items-center justify-center gap-3 w-10 self-stretch rounded-xl border bg-white hover:bg-gray-50 py-4"
    @click="chat.expanded = true"
  >
    <svg class="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
      <path fill-rule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clip-rule="evenodd" />
    </svg>
    <span class="text-xs font-medium text-gray-600 whitespace-nowrap [writing-mode:vertical-rl]">{{ t('aiTeacher.title') }}</span>
  </button>

  <!-- Collapsed, mobile: no "side" to collapse to on a stacked layout, so
       this stays a simple full-width accordion bar instead. -->
  <button
    v-if="!chat.expanded"
    type="button"
    class="md:hidden flex items-center justify-between gap-2 px-4 py-3 rounded-xl border bg-white w-full"
    @click="chat.expanded = true"
  >
    <span class="font-semibold text-gray-900">{{ t('aiTeacher.collapsedPrompt') }}</span>
    <svg class="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
      <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" clip-rule="evenodd" />
    </svg>
  </button>

  <!-- Expanded: full panel. Fixed width on desktop (a real sidebar, not a
       flexed column); full width on mobile where it's stacked below the video. -->
  <div v-if="chat.expanded" class="rounded-xl border bg-white flex flex-col w-full md:w-[340px] md:h-full">
    <div class="flex items-center justify-between gap-2 px-4 py-3 border-b">
      <span class="font-semibold text-gray-900 flex items-center gap-2">
        {{ t('aiTeacher.title') }}
        <span v-if="chat.status === 'ready'" class="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
          {{ t('courseDetail.aiGenerated') }}
        </span>
      </span>
      <button type="button" class="text-gray-400 hover:text-gray-600 shrink-0" :title="t('aiTeacher.collapsedPrompt')" @click="chat.expanded = false">
        <!-- collapses to the right edge on desktop -->
        <svg class="h-4 w-4 hidden md:block" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clip-rule="evenodd" />
        </svg>
        <!-- collapses upward on mobile -->
        <svg class="h-4 w-4 md:hidden" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M14.77 12.79a.75.75 0 01-1.06-.02L10 8.832 6.29 12.77a.75.75 0 11-1.08-1.04l4.25-4.5a.75.75 0 011.08 0l4.25 4.5a.75.75 0 01-.02 1.06z" clip-rule="evenodd" />
        </svg>
      </button>
    </div>

    <div class="border-t px-4 py-3 flex flex-col flex-1 min-h-0">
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
