<template>
  <!-- Rendered inside the course page's tab strip, so this component owns
       only the panel body — no collapse toggle, no fixed positioning. The
       tab itself is the show/hide control. -->
  <div class="ps-card flex flex-col overflow-hidden !rounded-2xl">
    <div class="flex items-center gap-2.5 border-b-2 border-line bg-brand-deep px-4 py-3.5 text-white">
      <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-white/30 bg-white/15">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2l1.9 4.6L18.5 8.5 13.9 10.4 12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2zM18 14l.95 2.3 2.3.95-2.3.95L18 20.5l-.95-2.3-2.3-.95 2.3-.95L18 14z" />
        </svg>
      </span>
      <span class="min-w-0 flex-1 leading-tight">
        <span class="ps-eyebrow !text-lime">AI generated</span>
        <span class="block truncate font-bold">{{ t('aiTeacher.title') }}</span>
      </span>
    </div>

    <div class="flex flex-col flex-1 min-h-0 bg-canvas">
      <div v-if="chat.status === 'loading'" class="flex items-center gap-2 text-base text-ink-soft px-4 py-6">
        <svg class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 12a9 9 0 11-6.219-8.56" />
        </svg>
        {{ t('aiTeacher.loading') }}
      </div>

      <div v-else-if="chat.status === 'no_captions'" class="text-base text-ink-soft px-4 py-6">
        {{ t('aiTeacher.noCaptions') }}
      </div>

      <div v-else-if="chat.status === 'fatal_error'" class="text-base text-coral-deep px-4 py-6">
        {{ t('aiTeacher.loadFailed') }}
      </div>

      <template v-else-if="chat.status === 'ready'">
        <ul class="flex-1 min-h-[200px] max-h-[420px] overflow-y-auto px-4 py-4 space-y-4">
          <!-- Empty state, so a fresh chat isn't just a blank box -->
          <li v-if="!chat.messages.length" class="text-center py-8">
            <span class="grid place-items-center w-12 h-12 rounded-full bg-brand-tint text-brand mx-auto mb-3">
              <svg class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l1.9 4.6L18.5 8.5 13.9 10.4 12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2z" />
              </svg>
            </span>
            <p class="text-base text-ink-soft">{{ t('aiTeacher.emptyState') }}</p>
          </li>

          <li
            v-for="(m, i) in chat.messages"
            :key="i"
            class="flex gap-2"
            :class="m.role === 'assistant' ? 'justify-start' : 'justify-end'"
          >
            <!-- Assistant avatar -->
            <span
              v-if="m.role === 'assistant'"
              class="shrink-0 grid place-items-center w-8 h-8 rounded-full bg-teal-deep text-white mt-0.5"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l1.9 4.6L18.5 8.5 13.9 10.4 12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2z" />
              </svg>
            </span>

            <div class="max-w-[80%]">
              <span
                v-if="m.role === 'assistant' && m.proactive"
                class="inline-block text-xs font-medium text-brand mb-1"
              >{{ t('aiTeacher.title') }}{{ t('aiTeacher.proactiveLabel') }}</span>
              <p
                class="text-base whitespace-pre-wrap leading-relaxed px-3.5 py-2.5 rounded-2xl"
                :class="m.role === 'assistant'
                  ? 'bg-white border border-line/15 text-ink rounded-tl-sm'
                  : 'bg-brand text-white rounded-tr-sm'"
              >{{ m.content }}</p>
            </div>
          </li>

          <!-- Typing indicator while a reply is in flight -->
          <li v-if="chat.chatPending" class="flex gap-2 justify-start">
            <span class="shrink-0 grid place-items-center w-8 h-8 rounded-full bg-teal-deep text-white mt-0.5">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l1.9 4.6L18.5 8.5 13.9 10.4 12 15l-1.9-4.6L5.5 8.5l4.6-1.9L12 2z" />
              </svg>
            </span>
            <p class="bg-white border border-line/15 rounded-2xl rounded-tl-sm px-3.5 py-3 flex items-center gap-1">
              <span class="w-2 h-2 rounded-full bg-line/30 animate-bounce" style="animation-delay:0ms"></span>
              <span class="w-2 h-2 rounded-full bg-line/30 animate-bounce" style="animation-delay:150ms"></span>
              <span class="w-2 h-2 rounded-full bg-line/30 animate-bounce" style="animation-delay:300ms"></span>
            </p>
          </li>
        </ul>

        <div class="border-t bg-white px-3 py-3">
          <p v-if="chat.chatError" class="text-coral-deep text-base mb-2">
            {{ t('aiTeacher.chatError') }}
            <button type="button" class="underline font-medium" :disabled="chat.chatPending" @click="chat.retryLastRequest()">
              {{ t('aiTeacher.retry') }}
            </button>
          </p>

          <form class="flex gap-2 items-end" @submit.prevent="chat.askQuestion()">
            <input
              v-model="chat.chatInput"
              :disabled="chat.chatPending"
              :placeholder="t('aiTeacher.askPlaceholder')"
              class="flex-1 min-w-0 min-h-[48px] border border-line/20 rounded-full px-4 text-base focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand disabled:bg-canvas"
            />
            <button
              type="submit"
              :disabled="chat.chatPending || !chat.chatInput?.trim()"
              class="shrink-0 w-12 h-12 grid place-items-center rounded-full bg-brand text-white disabled:opacity-40 hover:bg-brand-deep transition-colors"
              :title="t('aiTeacher.send')"
              :aria-label="t('aiTeacher.send')"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({
  chat: { type: Object, required: true },
})
const chat = props.chat
</script>
