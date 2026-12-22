<script setup>
  import { ArrowDownload20Regular, ArrowLeft20Regular, ChatHelp24Regular, DocumentPdf20Regular } from '@vicons/fluent'
  import { useSupportRequestStore } from '@/store/modules/index.js'
  import { openSafeUrl } from '@/utils/sanitize.js'
  import Utils from '@/utils/Utils.js'
  import { formatFileSize } from '@/pages/chat/live-chat/ui/format.js'
  import StatusChip from './StatusChip.vue'
  import ReplyForm from './ReplyForm.vue'
  import WorkerAvatar from './WorkerAvatar.vue'

  defineProps({ canWrite: { type: Boolean, default: false } })

  const store = useSupportRequestStore()

  // Ochilganda va javob yozilganda oxirgi xabar ko'rinsin.
  const scrollRef = ref(null)
  watch(
    () => [store.detail?.id, store.detail?.replies?.length],
    async () => {
      await nextTick()
      if (scrollRef.value) scrollRef.value.scrollTop = scrollRef.value.scrollHeight
    }
  )
</script>

<template>
  <div class="min-h-0 flex-col">
    <div
      v-if="!store.selectedId"
      class="request-stream flex h-full flex-col items-center justify-center gap-1 p-6 text-center"
    >
      <div class="mb-3 flex size-16 items-center justify-center rounded-full bg-brand-surface">
        <n-icon size="30" class="text-primary"><ChatHelp24Regular /></n-icon>
      </div>
      <div class="text-base font-semibold text-textColor0">{{ $t('supportRequestsPage.chooseTitle') }}</div>
      <div class="max-w-[300px] text-sm text-textColor3">{{ $t('supportRequestsPage.choose') }}</div>
    </div>

    <template v-else>
      <div class="grid-head">
        <n-button class="-ml-2! lg:hidden!" quaternary circle :aria-label="$t('content.back')" @click="store.close()">
          <template #icon><ArrowLeft20Regular /></template>
        </n-button>
        <template v-if="store.detail">
          <WorkerAvatar :name="store.detail.worker?.name" />
          <div class="min-w-0 flex-1">
            <div class="truncate text-[15px] leading-5 font-semibold text-textColor0">
              {{ store.detail.worker?.name || $t('supportRequestsPage.unknownWorker') }}
            </div>
            <div class="mt-0.5 truncate text-xs text-textColor3">
              {{ store.detail.organization?.name || $t('supportRequestsPage.noOrganization') }}
              <template v-if="store.detail.platform">
                · {{ store.detail.platform }} {{ store.detail.app_version }}
              </template>
            </div>
          </div>
          <StatusChip class="shrink-0" :status="store.detail.status" />
        </template>
        <template v-else-if="!store.detailError">
          <n-skeleton circle :width="40" :height="40" />
          <div class="flex flex-1 flex-col gap-2">
            <n-skeleton round :height="12" width="200px" />
            <n-skeleton round :height="10" width="140px" />
          </div>
        </template>
      </div>

      <div ref="scrollRef" class="request-stream min-h-0 flex-1 overflow-y-auto">
        <div v-if="store.detailError" class="flex flex-col items-center gap-3 px-6 py-16">
          <span class="text-sm text-textColor2">{{ $t('supportRequestsPage.loadError') }}</span>
          <n-button size="small" @click="store._show()">{{ $t('content.retry') }}</n-button>
        </div>
        <div v-else class="flex flex-col gap-3 p-4">
          <n-skeleton v-if="!store.detail" class="rounded-2xl!" height="88px" width="60%" />
          <template v-else>
            <div class="bubble self-start rounded-bl-md bg-[var(--chat-bubble-in-bg)]">
              <p v-if="store.detail.text" class="bubble__text text-textColor0">{{ store.detail.text }}</p>
              <div v-if="store.detail.files.length" class="flex flex-col gap-2">
                <button
                  v-for="file in store.detail.files"
                  :key="file.id"
                  type="button"
                  :disabled="!file.url"
                  class="group flex w-[300px] max-w-full cursor-pointer items-center gap-3 rounded-xl bg-surface-ground/60 p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                  @click="openSafeUrl(file.url)"
                >
                  <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-fig-red-100 text-fig-red">
                    <n-icon size="22"><DocumentPdf20Regular /></n-icon>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[13px] leading-[18px] font-medium text-textColor0">{{ file.name }}</span>
                    <span class="block text-xs text-textColor3">PDF · {{ formatFileSize(file.size) }}</span>
                  </span>
                  <n-icon size="18" class="shrink-0 text-textColor3 transition-colors group-hover:text-primary">
                    <ArrowDownload20Regular />
                  </n-icon>
                </button>
              </div>
              <n-collapse v-if="store.detail.edits?.length">
                <n-collapse-item :title="$t('supportRequestsPage.oldTexts')" name="edits">
                  <p
                    v-for="(edit, i) in store.detail.edits"
                    :key="i"
                    class="bubble__text mt-1 border-l-2 border-surface-line pl-3 text-textColor2"
                  >
                    {{ edit.old_text }}
                  </p>
                </n-collapse-item>
              </n-collapse>
              <div class="text-right text-[11px] leading-4 text-textColor3 tabular-nums">
                <template v-if="store.detail.edited_at">{{ $t('supportRequestsPage.edited') }} · </template>
                {{ Utils.dateTimeShortLabel(store.detail.created_at) }}
              </div>
            </div>

            <div
              v-for="reply in store.detail.replies"
              :key="reply.id"
              class="bubble self-end rounded-br-md bg-[var(--chat-bubble-own-bg)]"
            >
              <div v-if="reply.author" class="text-xs leading-4 font-semibold text-[var(--chat-bubble-own-accent)]">
                {{ reply.author }}
              </div>
              <p class="bubble__text text-[var(--chat-bubble-own-text)]">{{ reply.text }}</p>
              <div class="text-right text-[11px] leading-4 text-[var(--chat-bubble-own-muted)] tabular-nums">
                {{ Utils.dateTimeShortLabel(reply.created_at) }}
              </div>
            </div>
          </template>
        </div>
      </div>

      <ReplyForm v-if="store.detail && canWrite" :key="store.selectedId" />
    </template>
  </div>
</template>

<style scoped>
  .request-stream {
    background-color: color-mix(in srgb, var(--surface-ground) 55%, transparent);
    background-image: radial-gradient(color-mix(in srgb, var(--textColor3) 16%, transparent) 1px, transparent 1px);
    background-size: 22px 22px;
  }
  .bubble {
    display: flex;
    max-width: min(80%, 640px);
    flex-direction: column;
    gap: 6px;
    padding: 10px 14px 8px;
    border-top-left-radius: 18px;
    border-top-right-radius: 18px;
    box-shadow: var(--card-shadow);
  }
  .bubble.self-start {
    border-bottom-right-radius: 18px;
  }
  .bubble.self-end {
    border-bottom-left-radius: 18px;
  }
  .bubble__text {
    font-size: 14px;
    line-height: 20px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
