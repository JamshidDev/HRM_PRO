<script setup>
  import { Send20Filled, Settings20Regular, TextBulletListSquare20Regular } from '@vicons/fluent'
  import { useSupportRequestStore } from '@/store/modules/index.js'

  const MAX = 5000
  const store = useSupportRequestStore()

  const text = computed({
    get: () => store.drafts[store.selectedId] ?? '',
    set: (v) => (store.drafts[store.selectedId] = v)
  })
  const sending = computed(() => store.sendingId !== null)

  const pickerOpen = ref(false)
  const inputRef = ref(null)

  // Yozilgan matn o'chmaydi — tayyor javob uning davomiga qo'shiladi.
  const onPick = (template) => {
    const current = text.value.trimEnd()
    text.value = (current ? `${current}\n${template.text}` : template.text).slice(0, MAX)
    pickerOpen.value = false
    nextTick(() => inputRef.value?.focus())
  }

  const onManage = () => {
    pickerOpen.value = false
    store.templatesVisible = true
  }

  // Jonli chatdagidek: Enter — yuborish, Shift + Enter — yangi qator. Sensorli qurilmada Enter — yangi qator.
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const onKeydown = (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return
    if (isTouch && !e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    store._reply()
  }
</script>

<template>
  <!-- skip-format: ruscha / kirill javob ham yozilsin (umumiy formatlagich kirillni o'chiradi). -->
  <!-- Bir qatorli ixcham satr: matn ko'paysa yuqoriga o'sadi, tugmalar pastda qoladi. -->
  <div class="grid-foot items-end! py-[11px]">
    <n-popover
      v-model:show="pickerOpen"
      trigger="click"
      placement="top-start"
      :show-arrow="false"
      class="rounded-2xl! p-0!"
    >
      <template #trigger>
        <n-button
          class="size-11! shrink-0"
          secondary
          circle
          :disabled="sending"
          :title="$t('supportRequestsPage.templates')"
          :aria-label="$t('supportRequestsPage.templates')"
        >
          <template #icon><n-icon size="22"><TextBulletListSquare20Regular /></n-icon></template>
        </n-button>
      </template>
      <div class="flex w-[360px] max-w-[calc(100vw-48px)] flex-col">
        <div class="flex items-center justify-between gap-2 border-b border-surface-line/60 py-2 pr-2 pl-4">
          <span class="text-sm font-semibold text-textColor0">{{ $t('supportRequestsPage.templates') }}</span>
          <n-button
            quaternary
            circle
            size="small"
            :title="$t('supportRequestsPage.manageTemplates')"
            :aria-label="$t('supportRequestsPage.manageTemplates')"
            @click="onManage"
          >
            <template #icon><Settings20Regular /></template>
          </n-button>
        </div>
        <div class="flex max-h-[320px] flex-col overflow-y-auto p-2">
          <div v-if="!store.templates.length" class="flex flex-col items-center gap-3 px-4 py-6">
            <span class="text-center text-sm text-textColor3">{{ $t('supportRequestsPage.templatesEmpty') }}</span>
            <n-button size="small" type="primary" secondary @click="onManage">{{ $t('content.add') }}</n-button>
          </div>
          <button
            v-for="item in store.templates"
            :key="item.id"
            type="button"
            class="w-full shrink-0 cursor-pointer rounded-xl px-3 py-2.5 text-left transition-colors outline-none hover:bg-surface-ground focus-visible:bg-surface-ground"
            @click="onPick(item)"
          >
            <span class="block truncate text-sm leading-5 font-medium text-textColor0">{{ item.title }}</span>
            <span class="mt-0.5 line-clamp-2 text-xs leading-4 break-words text-textColor3">{{ item.text }}</span>
          </button>
        </div>
      </div>
    </n-popover>
    <n-input
      ref="inputRef"
      v-model:value="text"
      class="reply-input skip-format min-w-0 flex-1"
      type="textarea"
      :maxlength="MAX"
      :autosize="{ minRows: 1, maxRows: 8 }"
      :disabled="sending"
      :placeholder="$t('supportRequestsPage.replyPlaceholder')"
      @keydown="onKeydown"
    />
    <n-button
      class="size-11! shrink-0"
      type="primary"
      circle
      :loading="sending"
      :disabled="!text.trim()"
      :title="`${$t('content.send')} (Enter)`"
      :aria-label="$t('content.send')"
      @click="store._reply()"
    >
      <template #icon><n-icon size="20"><Send20Filled /></n-icon></template>
    </n-button>
  </div>
</template>

<style scoped>
  .reply-input {
    --n-border-radius: 22px !important;
    --n-padding-left: 16px !important;
    --n-padding-right: 16px !important;
    --n-padding-vertical: 11px !important;
    --n-line-height-textarea: 20px !important;
  }
</style>
