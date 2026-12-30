<script setup>
  import { useAIConversationStore } from '@/store/modules/index.js'
  import MoreToggle from './MoreToggle.vue'

  // Ochiq kunning savollari. Yangi so'rov yo'q: ekrandagi suhbatdan olinadi.
  const props = defineProps({ questions: { type: Array, required: true } })
  const emit = defineEmits(['picked'])

  const store = useAIConversationStore()
  const VISIBLE = 5
  const expanded = ref(false)
  const visible = computed(() =>
    expanded.value ? props.questions : props.questions.slice(0, VISIBLE)
  )
  const hidden = computed(() => props.questions.length - visible.value.length)

  const goTo = (question) => {
    const box = store.scrollContainer
    const el = box?.querySelector(`[data-key="${question.key}"]`)
    if (!el) return
    emit('picked')
    // 72px: tepadagi sana belgisi savolni yopib qo'ymasin.
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top - 72
    box.scrollTo({ top: box.scrollTop + top, behavior: 'smooth' })
    // Qaysi savolligi bir marta yonib ko'rinadi.
    const ring = 'color-mix(in srgb, var(--primary-color) 45%, transparent)'
    el.querySelector('.msg-bubble')?.animate(
      [
        { boxShadow: `0 0 0 0 ${ring}` },
        { boxShadow: `0 0 0 5px ${ring}`, offset: 0.25 },
        { boxShadow: `0 0 0 5px ${ring}`, offset: 0.6 },
        { boxShadow: '0 0 0 5px transparent' }
      ],
      { duration: 1400, delay: 300, easing: 'ease-out' }
    )
  }
</script>

<template>
  <div class="day-questions">
    <button
      v-for="(question, index) in visible"
      :key="question.key"
      type="button"
      class="day-question"
      :style="{ animationDelay: `${Math.min(index, 8) * 30}ms` }"
      :title="question.question"
      @click="goTo(question)"
    >
      {{ question.question }}
    </button>
    <MoreToggle
      v-if="hidden || (expanded && questions.length > VISIBLE)"
      v-model:expanded="expanded"
      :hidden="hidden"
    />
  </div>
</template>

<style scoped>
  .day-questions {
    margin: 2px 0 8px 16px;
    padding-left: 8px;
    border-left: 1px solid color-mix(in srgb, var(--color-textColor0) 14%, transparent);
  }
  .day-question {
    display: block;
    width: 100%;
    height: 32px;
    padding: 0 8px;
    overflow: hidden;
    border-radius: 8px;
    font-size: 13px;
    line-height: 32px;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
    color: var(--color-textColor2);
    animation: ai-rise 0.3s cubic-bezier(0.22, 1, 0.36, 1) backwards;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }
  .day-question:hover {
    color: var(--color-textColor0);
    background: color-mix(in srgb, var(--color-textColor0) 6%, transparent);
  }
  .day-question:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
</style>
