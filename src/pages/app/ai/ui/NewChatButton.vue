<script setup>
  import { Broom24Regular } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'

  const store = useAIConversationStore()
</script>

<template>
  <button
    v-if="store.messages.length || store.newChatLoading"
    type="button"
    :disabled="store.loading || store.newChatLoading"
    :title="$t('aiConversation.newChat.hint')"
    :aria-label="$t('aiConversation.newChat.clear')"
    @click="store.newChat()"
    class="h-12 px-4 rounded-full flex items-center justify-center gap-2 cursor-pointer shrink-0 transition-colors text-textColor2 text-sm font-medium disabled:opacity-50 disabled:cursor-default"
  >
    <n-icon size="20"><Broom24Regular /></n-icon>
    <span class="hidden sm:inline">{{ $t('aiConversation.newChat.clear') }}</span>
  </button>
</template>
