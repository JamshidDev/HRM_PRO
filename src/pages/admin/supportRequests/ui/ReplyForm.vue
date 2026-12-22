<script setup>
  import { Send20Regular, TextBulletListSquare20Regular } from '@vicons/fluent'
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

  const onKeydown = (e) => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.isComposing) return
    e.preventDefault()
    store._reply()
  }
</script>

<template>
  <div class="flex shrink-0 flex-col gap-2 border-t border-surface-line p-3">
    <n-input
      ref="inputRef"
      v-model:value="text"
      type="textarea"
      :maxlength="MAX"
      :autosize="{ minRows: 2, maxRows: 8 }"
      :disabled="sending"
      :placeholder="$t('supportRequestsPage.replyPlaceholder')"
      @keydown="onKeydown"
    />
    <div class="flex flex-wrap items-center justify-between gap-2">
      <n-popover v-model:show="pickerOpen" trigger="click" placement="top-start" :show-arrow="false">
        <template #trigger>
          <n-button secondary :disabled="sending">
            <template #icon><TextBulletListSquare20Regular /></template>
            {{ $t('supportRequestsPage.templates') }}
          </n-button>
        </template>
        <div class="flex w-[320px] max-w-[calc(100vw-48px)] flex-col gap-2">
          <div class="flex max-h-[300px] flex-col gap-1 overflow-y-auto">
            <span v-if="!store.templates.length" class="py-4 text-center text-sm text-textColor3">
              {{ $t('supportRequestsPage.templatesEmpty') }}
            </span>
            <button
              v-for="item in store.templates"
              :key="item.id"
              type="button"
              class="w-full shrink-0 cursor-pointer rounded-lg px-2 py-2 text-left hover:bg-surface-ground"
              @click="onPick(item)"
            >
              <span class="block truncate text-sm font-medium text-textColor1">{{ item.title }}</span>
              <span class="line-clamp-2 text-xs break-words text-textColor3">{{ item.text }}</span>
            </button>
          </div>
          <n-button size="small" @click="onManage">
            {{ $t('supportRequestsPage.manageTemplates') }}
          </n-button>
        </div>
      </n-popover>
      <n-button type="primary" :loading="sending" :disabled="!text.trim()" @click="store._reply()">
        <template #icon><Send20Regular /></template>
        {{ $t('content.send') }}
      </n-button>
    </div>
  </div>
</template>
