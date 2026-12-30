<script setup>
  import i18n from '@/i18n/index.js'
  import { useAIConversationStore } from '@/store/modules/index.js'
  import { ChatMultiple24Regular, Dismiss20Regular, Edit16Regular, Mic24Regular, Stop24Filled } from '@vicons/fluent'
  import Aitelegram from '@/assets/icons/AItelegram.svg'

  defineProps({
    showPanel: {
      type: Boolean,
      default: true
    }
  })

  const store = useAIConversationStore()

  const inputRef = ref(null)
  const sendLabel = computed(() =>
    i18n.global.t(store.loading ? 'aiConversation.voice.stop' : 'aiConversation.form.send')
  )

  // Enter = yuborish, Shift + Enter = yangi qator (jonli chatdagidek).
  const onEnter = (e) => {
    if (e.shiftKey || e.isComposing) return
    e.preventDefault()
    store.sendMessage()
  }

  // Sichqonchali qurilmada darrov yozish mumkin; telefonda klaviatura o'zi ochilib qolmaydi.
  onMounted(() => {
    if (window.matchMedia('(hover: hover)').matches) inputRef.value?.focus()
  })

  // Tahrirlash boshlansa kursor matn oxiriga qo'yiladi.
  watch(
    () => store.editing,
    async (editing) => {
      if (!editing) return
      await nextTick()
      const el = inputRef.value?.textareaElRef
      el?.focus()
      el?.setSelectionRange(el.value.length, el.value.length)
    },
    { flush: 'post' }
  )
  // Esc faqat tahrirlashni bekor qiladi, chat oynasini yopmaydi.
  const onEsc = (e) => {
    if (!store.editing) return
    e.stopPropagation()
    store.cancelEdit()
  }
  const onKeydown = (e) => {
    if (e.key === 'Enter') onEnter(e)
    else if (e.key === 'Escape') onEsc(e)
  }
</script>

<template>
  <button
    v-if="store.historyMode && store.today !== store.questionParams.date"
    type="button"
    class="kb-back ai-rise w-full max-w-[800px] h-14 rounded-3xl flex justify-center items-center gap-2 cursor-pointer font-medium text-primary border border-surface-line"
    @click="store.backToToday()"
  >
    <n-icon size="22"><ChatMultiple24Regular /></n-icon>
    {{ $t('aiConversation.form.goChat') }}
  </button>
  <div v-else class="w-full max-w-[800px]">
    <Transition name="kb-edit">
      <div v-if="store.editing" class="kb-edit">
        <n-icon size="16" class="text-primary"><Edit16Regular /></n-icon>
        <span class="flex-1 min-w-0 truncate">{{ $t('aiConversation.edit.title') }}</span>
        <button
          type="button"
          class="kb-edit__close"
          :title="$t('aiConversation.edit.cancel')"
          :aria-label="$t('aiConversation.edit.cancel')"
          @click="store.cancelEdit()"
        >
          <n-icon size="18"><Dismiss20Regular /></n-icon>
        </button>
      </div>
    </Transition>
    <div class="flex items-end gap-2 w-full">
      <n-input
        ref="inputRef"
        v-model:value="store.payload.question"
        type="textarea"
        :bordered="false"
        class="keyboard-input skip-format flex-1 rounded-3xl! px-2 border border-surface-line text-base! font-medium! text-textColor0"
        :class="showPanel ? 'keyboard-input--page' : 'keyboard-input--modal'"
        :autosize="{ minRows: 1, maxRows: 5 }"
        :placeholder="$t('aiConversation.form.askQuestion')"
        @keydown="onKeydown"
      />
      <!-- Ovozli suhbat rejimi -->
      <button
        type="button"
        :disabled="store.loading"
        :title="$t('aiConversation.voice.title')"
        :aria-label="$t('aiConversation.voice.title')"
        class="kb-mic w-14 h-14 shrink-0 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        @click="store.openVoiceMode()"
      >
        <n-icon size="22"><Mic24Regular /></n-icon>
      </button>
      <!-- Bitta tugma: yuborish ↔ to'xtatish, belgisi yumshoq almashadi -->
      <button
        type="button"
        :disabled="!store.loading && !store.payload.question?.trim()"
        :title="sendLabel"
        :aria-label="sendLabel"
        class="kb-send w-14 h-14 shrink-0 rounded-full bg-primary hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
        @click="store.loading ? store.stopAnswer() : store.sendMessage()"
      >
        <Transition name="kb-icon" mode="out-in">
          <n-icon :key="String(store.loading)" size="20" class="text-white">
            <Stop24Filled v-if="store.loading" />
            <Aitelegram v-else />
          </n-icon>
        </Transition>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .kb-send,
  .kb-mic {
    transition:
      opacity 0.2s ease,
      background-color 0.2s ease,
      transform 0.18s ease;
  }
  .kb-send:not(:disabled):active,
  .kb-mic:not(:disabled):active {
    transform: scale(0.92);
  }
  .kb-icon-enter-active,
  .kb-icon-leave-active {
    transition:
      opacity 0.12s ease,
      transform 0.12s ease;
  }
  .kb-icon-enter-from,
  .kb-icon-leave-to {
    opacity: 0;
    transform: scale(0.5);
  }
  .kb-edit {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 4px 6px 16px;
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
    color: var(--color-textColor2);
  }
  .kb-edit__close {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  .kb-edit__close:hover {
    background: color-mix(in srgb, var(--color-textColor0) 10%, transparent);
  }
  .kb-edit-enter-active,
  .kb-edit-leave-active {
    transition:
      height 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.18s ease;
  }
  .kb-edit-enter-from,
  .kb-edit-leave-to {
    height: 0;
    opacity: 0;
  }
  .keyboard-input {
    transition: border-color 0.2s ease;
  }
  .kb-back {
    background: var(--surface-section);
  }
  .kb-back .n-icon {
    transition: transform 0.2s ease;
  }
  .kb-back:hover .n-icon {
    transform: translateX(-3px);
  }
  .kb-back:hover {
    border-color: var(--primary-color);
  }
  /* 1 qatorda tugmalar bilan teng (56px), matn ko'paysa yuqoriga o'sadi. */
  .keyboard-input {
    min-height: 56px;
    padding-top: 10px;
    padding-bottom: 10px;
  }
  .kb-mic {
    background: var(--surface-line);
    color: var(--color-textColor0);
  }

  .keyboard-input--modal {
    --n-color: #eaecf0 !important;
    --n-color-focus: #eaecf0 !important;
  }
  [data-theme='dark'] .keyboard-input--modal {
    --n-color: var(--surface-line) !important;
    --n-color-focus: var(--surface-line) !important;
  }

  .keyboard-input--page {
    --n-color: var(--surface-section) !important;
    --n-color-focus: var(--surface-section) !important;
  }
  .keyboard-input--page:focus-within {
    border-color: var(--primary-color) !important;
  }
</style>
