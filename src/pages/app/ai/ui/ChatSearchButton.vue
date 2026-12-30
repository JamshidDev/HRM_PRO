<script setup>
  import { Search24Regular } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'

  const store = useAIConversationStore()
</script>

<template>
  <button
    v-if="store.messages.length"
    type="button"
    :title="$t('aiConversation.find.title')"
    :aria-label="$t('aiConversation.find.title')"
    :aria-expanded="store.searchOpen"
    class="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer shrink-0 transition-colors"
    @click="store.searchOpen = !store.searchOpen"
  >
    <n-icon size="20" :class="store.searchOpen ? 'text-primary' : 'text-textColor2'">
      <Search24Regular />
    </n-icon>
  </button>
</template>
