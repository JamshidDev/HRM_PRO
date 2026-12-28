<script setup>
  import { useAccountStore, useAIConversationStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import ThreeStar from '@/assets/icons/threeStar.svg'

  defineProps({
    showPanel: {
      type: Boolean,
      default: true
    }
  })

  const store = useAIConversationStore()

  const accountStore = useAccountStore()
  const { t } = i18n.global

  // Aida bergan savollar kelmasa — ruxsatga qarab tanlangan umumiy savollar.
  const fallback = computed(() =>
    [
      ['whoAmI'],
      ['whatCanIDo'],
      ['atWork', 'turnstile-dashboard-read'],
      ['onLeave', 'hr-vacations-read'],
      ['mySchedule']
    ]
      .filter(([, permission]) => !permission || accountStore.checkPermission(permission))
      .slice(0, 4)
      .map(([key]) => t(`aiConversation.suggestions.${key}`))
  )
  const suggestions = computed(() =>
    store.suggestions.length ? store.suggestions : fallback.value
  )
</script>

<template>
  <div
    class="w-full max-w-[800px] mx-auto py-3 flex flex-wrap gap-3"
    :class="showPanel ? 'justify-center px-4' : 'justify-start'"
  >
    <button
      v-for="text in suggestions"
      :key="text"
      type="button"
      @click="store.sendSuggestion(text)"
      :class="showPanel ? 'suggestion-chip-page' : 'suggestion-chip'"
      class="flex items-center gap-3 rounded-2xl hover:opacity-80 text-textColor0 px-6 py-2 text-base font-medium transition-opacity text-left cursor-pointer whitespace-nowrap"
    >
      <n-icon size="32" class="shrink-0">
        <ThreeStar />
      </n-icon>
      <span>{{ text }}</span>
    </button>
  </div>
</template>

<style scoped>
  .suggestion-chip {
    background: #eff8ff;
  }
  [data-theme='dark'] .suggestion-chip {
    background: rgba(18, 121, 240, 0.14);
  }

  .suggestion-chip-page {
    background: rgba(209, 233, 255, 0.5);
  }
  [data-theme='dark'] .suggestion-chip-page {
    background: rgba(18, 121, 240, 0.14);
  }
</style>
