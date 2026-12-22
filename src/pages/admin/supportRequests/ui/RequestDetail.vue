<script setup>
  import { ArrowLeft20Regular, DocumentPdf20Regular } from '@vicons/fluent'
  import { useAccountStore, useSupportRequestStore } from '@/store/modules/index.js'
  import { openSafeUrl } from '@/utils/sanitize.js'
  import Utils from '@/utils/Utils.js'
  import { formatFileSize } from '@/pages/chat/live-chat/ui/format.js'
  import StatusChip from './StatusChip.vue'
  import ReplyForm from './ReplyForm.vue'

  const store = useSupportRequestStore()
  const accStore = useAccountStore()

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
  <div class="flex h-full min-h-0 flex-col">
    <div v-if="!store.selectedId" class="flex h-full items-center justify-center p-6">
      <span class="text-center text-sm text-textColor3">{{ $t('supportRequestsPage.choose') }}</span>
    </div>

    <template v-else>
      <div class="flex shrink-0 items-center gap-2 border-b border-surface-line p-3">
        <n-button
          class="lg:hidden!"
          quaternary
          circle
          :aria-label="$t('content.back')"
          @click="store.close()"
        >
          <template #icon><ArrowLeft20Regular /></template>
        </n-button>
        <template v-if="store.detail">
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-semibold text-textColor1">
              {{ store.detail.worker?.name || $t('supportRequestsPage.unknownWorker') }}
            </div>
            <div class="truncate text-xs text-textColor3">
              {{ store.detail.organization?.name || $t('supportRequestsPage.noOrganization') }}
              <template v-if="store.detail.platform">
                · {{ store.detail.platform }} {{ store.detail.app_version }}
              </template>
            </div>
          </div>
          <StatusChip :status="store.detail.status" />
        </template>
      </div>

      <div ref="scrollRef" class="min-h-0 flex-1 overflow-y-auto bg-surface-ground p-4">
        <div v-if="store.detailError" class="flex flex-col items-center gap-3 py-16">
          <span class="text-sm text-textColor2">{{ $t('supportRequestsPage.loadError') }}</span>
          <n-button size="small" @click="store._show()">{{ $t('content.retry') }}</n-button>
        </div>
        <n-skeleton v-else-if="!store.detail" class="rounded-2xl!" height="96px" width="70%" />
        <div v-else class="flex flex-col gap-3">
          <div class="max-w-[85%] self-start rounded-2xl rounded-bl-md bg-surface-section px-4 py-3">
            <p
              v-if="store.detail.text"
              class="text-sm break-words whitespace-pre-wrap text-textColor1"
            >
              {{ store.detail.text }}
            </p>
            <div v-if="store.detail.files.length" class="mt-2 flex flex-col gap-2">
              <button
                v-for="file in store.detail.files"
                :key="file.id"
                type="button"
                :disabled="!file.url"
                class="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-surface-line px-3 py-2 text-left transition-colors hover:bg-surface-ground disabled:cursor-not-allowed disabled:opacity-60"
                @click="openSafeUrl(file.url)"
              >
                <n-icon size="20" class="shrink-0 text-fig-text-red"><DocumentPdf20Regular /></n-icon>
                <span class="min-w-0 flex-1 truncate text-sm text-textColor1">{{ file.name }}</span>
                <span class="shrink-0 text-xs text-textColor3">{{ formatFileSize(file.size) }}</span>
              </button>
            </div>
            <div class="mt-1 text-xs text-textColor3">
              {{ Utils.dateTimeShortLabel(store.detail.created_at) }}
              <template v-if="store.detail.edited_at">
                · {{ $t('supportRequestsPage.edited') }}
              </template>
            </div>
            <n-collapse v-if="store.detail.edits?.length" class="mt-2">
              <n-collapse-item :title="$t('supportRequestsPage.oldTexts')" name="edits">
                <p
                  v-for="(edit, i) in store.detail.edits"
                  :key="i"
                  class="mb-2 text-xs break-words whitespace-pre-wrap text-textColor2"
                >
                  {{ edit.old_text }}
                </p>
              </n-collapse-item>
            </n-collapse>
          </div>

          <div
            v-for="reply in store.detail.replies"
            :key="reply.id"
            class="max-w-[85%] self-end rounded-2xl rounded-br-md bg-fig-chip-brand px-4 py-3"
          >
            <p class="text-sm break-words whitespace-pre-wrap text-textColor1">{{ reply.text }}</p>
            <div class="mt-1 text-right text-xs text-textColor3">
              <template v-if="reply.author">{{ reply.author }} · </template>
              {{ Utils.dateTimeShortLabel(reply.created_at) }}
            </div>
          </div>
        </div>
      </div>

      <ReplyForm
        v-if="store.detail && accStore.checkPermission(accStore.pn.supportRequestsWrite)"
        :key="store.selectedId"
      />
    </template>
  </div>
</template>
