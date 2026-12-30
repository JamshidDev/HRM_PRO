<script setup>
  import { Add24Regular } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'

  const store = useAIConversationStore()
</script>

<template>
  <button
    v-if="store.messages.length || store.newChatLoading"
    type="button"
    :disabled="store.loading || store.newChatLoading"
    :title="$t('aiConversation.newChat.hint')"
    :aria-label="$t('aiConversation.form.newChat')"
    @click="store.newChat()"
    class="h-10 w-10 sm:h-12 sm:w-auto sm:px-4 rounded-full flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors text-textColor2 text-sm font-medium disabled:opacity-50 disabled:cursor-default"
  >
    <n-icon size="20"><Add24Regular /></n-icon>
    <span class="hidden sm:inline">{{ $t('aiConversation.form.newChat') }}</span>
  </button>
</template>
