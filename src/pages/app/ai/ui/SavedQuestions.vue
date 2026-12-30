<script setup>
  import { Dismiss16Regular, Star20Filled } from '@vicons/fluent'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import MoreToggle from './MoreToggle.vue'

  const emit = defineEmits(['picked'])
  const store = useAIConversationStore()

  // Ro'yxat uzaysa tarixni pastga surib yubormasin: ortig'i «Yana N ta» ostida.
  const VISIBLE = 2
  const expanded = ref(false)
  const collapsible = computed(() => store.saved.length > VISIBLE)
  const visible = computed(() =>
    collapsible.value && !expanded.value ? store.saved.slice(0, VISIBLE) : store.saved
  )
  watch(collapsible, (value) => !value && (expanded.value = false))

  const onAsk = (text) => {
    emit('picked')
    store.askSaved(text)
  }
</script>

<template>
  <section class="mb-4">
    <h3 class="text-xs font-medium text-textColor3 mb-1.5 mt-1 px-2">
      {{ $t('aiConversation.saved.title') }}
    </h3>
    <p v-if="!store.saved.length" class="ai-show px-2 text-xs leading-5 text-textColor3">
      {{ $t('aiConversation.saved.hint') }}
    </p>
    <TransitionGroup name="saved">
      <div v-for="text in visible" :key="text" class="saved-row">
        <button
          type="button"
          class="saved-row__ask"
          :disabled="store.loading || (store.questionLoading && !store.historyMode)"
          :title="text"
          @click="onAsk(text)"
        >
          <n-icon size="18" class="shrink-0 saved-row__star"><Star20Filled /></n-icon>
          <span class="flex-1 min-w-0 truncate">{{ text }}</span>
        </button>
        <button
          type="button"
          class="saved-row__remove"
          :title="$t('aiConversation.saved.remove')"
          :aria-label="$t('aiConversation.saved.remove')"
          @click="store.toggleSaved(text)"
        >
          <n-icon size="16"><Dismiss16Regular /></n-icon>
        </button>
      </div>
    </TransitionGroup>
    <MoreToggle v-if="collapsible" v-model:expanded="expanded" :hidden="store.saved.length - VISIBLE" />
  </section>
</template>

<style scoped>
  .saved-row {
    position: relative;
    height: 42px;
    overflow: hidden;
  }
  .saved-row__ask {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 40px;
    padding: 0 38px 0 8px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    color: var(--color-textColor0);
    transition: background-color 0.2s ease;
  }
  .saved-row__ask:disabled {
    cursor: default;
    opacity: 0.6;
  }
  .saved-row__ask:not(:disabled):hover {
    background: color-mix(in srgb, var(--color-textColor0) 6%, transparent);
  }
  .saved-row__star {
    color: var(--primary-color);
  }
  .saved-row__remove {
    position: absolute;
    top: 6px;
    right: 6px;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    cursor: pointer;
    color: var(--color-textColor3);
    transition:
      opacity 0.2s ease,
      background-color 0.2s ease;
  }
  .saved-row__remove:hover {
    color: var(--color-textColor0);
    background: color-mix(in srgb, var(--color-textColor0) 10%, transparent);
  }
  /* Telefonda sichqoncha yo'q: ✕ doim ko'rinadi. */
  @media (hover: hover) {
    .saved-row:not(:hover, :focus-within) .saved-row__remove {
      opacity: 0;
    }
  }
  .saved-row__ask:focus-visible,
  .saved-row__remove:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }

  /* Balandlik ham o'zgaradi: pastdagi tarix sakramay suriladi. */
  .saved-enter-active,
  .saved-leave-active {
    transition:
      height 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.2s ease;
  }
  .saved-enter-from,
  .saved-leave-to {
    height: 0;
    opacity: 0;
  }
</style>
