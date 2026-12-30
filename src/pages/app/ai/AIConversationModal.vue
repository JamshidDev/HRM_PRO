<script setup>
  import { Dismiss24Regular } from '@vicons/fluent'
  import { onKeyStroke } from '@vueuse/core'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import ConversationView from './ui/ConversationView.vue'
  import ChatSearchButton from './ui/ChatSearchButton.vue'
  import NewChatButton from './ui/NewChatButton.vue'
  import aiAssistantIcon from '@/assets/images/content/ai-assistant.svg?url'
  import extendIcon from '@/assets/icons/extend.png'
  import { AppPaths } from '@/utils/AppPaths.js'

  const store = useAIConversationStore()
  const router = useRouter()

  onKeyStroke('Escape', () => {
    if (!store.visible) return
    // Avval qidiruv yopiladi, keyin oyna.
    if (store.searchOpen) store.searchOpen = false
    else store.closeModal()
  })

  const openFullPage = () => {
    store.closeModal()
    router.push(AppPaths.AIConversation)
  }
</script>

<template>
  <Teleport to="body">
    <Transition name="ai-conversation-fade">
      <div v-if="store.visible" class="ai-conversation-panel fixed z-[300]">
        <n-card
          :bordered="false"
          size="huge"
          role="dialog"
          aria-modal="true"
          class="ai-conversation-card h-full"
          content-style="flex:1;min-height:0;overflow:hidden;padding:8px;display:flex;flex-direction:column;"
        >
          <div
            class="ai-conversation-header flex items-center justify-between px-4 py-2 shrink-0 rounded-t-[25px]"
          >
            <div class="flex items-center gap-2 min-w-0">
              <img
                :src="aiAssistantIcon"
                alt=""
                class="w-12 h-12 rounded-full object-cover select-none shrink-0"
                :class="store.messages.length ? 'hidden sm:block' : ''"
                draggable="false"
              />
              <h3 class="text-lg sm:text-2xl font-semibold text-primary truncate">
                {{ $t('aiConversation.aiAssistant') }}
              </h3>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <ChatSearchButton class="bg-surface-ground hover:bg-surface-line" />
              <NewChatButton class="bg-surface-ground hover:bg-surface-line" />
              <button
                type="button"
                :title="$t('aiConversation.actions.expand')"
                :aria-label="$t('aiConversation.actions.expand')"
                class="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-surface-ground hover:bg-surface-line flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                @click="openFullPage"
              >
                <img :src="extendIcon" alt="" class="w-4 h-4 select-none" draggable="false" />
              </button>
              <button
                type="button"
                :title="$t('aiConversation.actions.close')"
                :aria-label="$t('aiConversation.actions.close')"
                class="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-surface-ground hover:bg-surface-line flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                @click="store.closeModal()"
              >
                <n-icon size="24" class="text-textColor2">
                  <Dismiss24Regular />
                </n-icon>
              </button>
            </div>
          </div>
          <div class="flex-1 min-h-0">
            <ConversationView :show-panel="false" />
          </div>
        </n-card>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .ai-conversation-panel {
    bottom: 88px;
    right: 16px;
    width: min(620px, 92vw);
    height: min(620px, calc(100vh - 88px - 24px));
    transform-origin: bottom right;
    box-shadow: rgba(0, 0, 0, 0.16) 0px 12px 40px;
    border-radius: 25px;
    overflow: hidden;
  }

  .ai-conversation-card {
    --n-color: var(--surface-section) !important;
  }

  .ai-conversation-header {
    background: #eff8ff;
  }
  [data-theme='dark'] .ai-conversation-header {
    background: rgba(18, 121, 240, 0.14);
  }

  /* AI tugmasi tomondan ochiladi; yopilishi tezroq. */
  .ai-conversation-fade-enter-active {
    transition:
      opacity 0.2s ease,
      transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .ai-conversation-fade-leave-active {
    transition:
      opacity 0.16s ease,
      transform 0.18s ease-in;
  }
  .ai-conversation-fade-enter-from {
    opacity: 0;
    transform: scale(0.86) translateY(24px);
  }
  .ai-conversation-fade-leave-to {
    opacity: 0;
    transform: scale(0.94) translateY(12px);
  }
</style>
