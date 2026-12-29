<script setup>
  import {
    ArrowDownload20Regular,
    ArrowLeft20Regular,
    ArrowRight20Regular,
    BuildingMultiple24Regular,
    ChatHelp24Regular,
    DocumentPdf20Regular
  } from '@vicons/fluent'
  import { SUPPORT_STATUS, useAccountStore, useSupportRequestStore } from '@/store/modules/index.js'
  import { openSafeUrl } from '@/utils/sanitize.js'
  import Utils from '@/utils/Utils.js'
  import { formatFileSize } from '@/pages/chat/live-chat/ui/format.js'
  import StatusChip from './StatusChip.vue'
  import LoadError from './LoadError.vue'
  import ReplyForm from './ReplyForm.vue'
  import WorkerAvatar from './WorkerAvatar.vue'

  defineProps({ canWrite: { type: Boolean, default: false } })

  const store = useSupportRequestStore()
  const accStore = useAccountStore()
  // AI tugmasi oxirgi xabar ustida turib qolmasin — pastda unga joy qoldiriladi.
  const hasAi = computed(() => accStore.checkPermission(accStore.pn.ai))

  // Ochilganda va javob yozilganda oxirgi xabar ko'rinsin. Fonda kelgan javob yuqorini o'qiyotganni pastga tortmaydi.
  const NEAR_BOTTOM = 120
  const scrollRef = ref(null)
  watch(
    () => [store.detail?.user_id, store.detail?.messages?.length],
    async ([id], [oldId]) => {
      const box = scrollRef.value
      const near = !box || box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM
      await nextTick()
      // Ochilganda darhol, yangi javobda silliq tushadi.
      if (scrollRef.value && (id !== oldId || near))
        scrollRef.value.scrollTo({ top: scrollRef.value.scrollHeight, behavior: id === oldId ? 'smooth' : 'auto' })
    }
  )
</script>

<template>
  <div class="min-h-0 flex-col">
    <div
      v-if="!store.selectedId"
      class="request-stream h-full"
    >
      <div
        :key="String(store.orgPicked)"
        class="support-fade flex h-full flex-col items-center justify-center gap-1 p-6 text-center"
      >
        <div class="mb-3 flex size-16 items-center justify-center rounded-full bg-brand-surface">
          <n-icon size="30" class="text-primary">
            <ChatHelp24Regular v-if="store.orgPicked" />
            <BuildingMultiple24Regular v-else />
          </n-icon>
        </div>
        <div class="text-base font-semibold text-textColor0">
          {{ $t(store.orgPicked ? 'supportRequestsPage.chooseTitle' : 'supportRequestsPage.chooseOrgTitle') }}
        </div>
        <div class="max-w-[300px] text-sm text-textColor3">
          {{ $t(store.orgPicked ? 'supportRequestsPage.choose' : 'supportRequestsPage.chooseOrg') }}
        </div>
      </div>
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
            <div class="mt-0.5 truncate text-xs text-textColor3" :title="store.detail.organization?.name">
              {{ store.detail.organization?.name || $t('supportRequestsPage.noOrganization') }}
              <template v-if="store.detail.platform">
                · {{ store.detail.platform }} {{ store.detail.app_version }}
              </template>
            </div>
          </div>
          <StatusChip class="shrink-0" :status="store.detail.status" />
          <!-- Javob yozilgach — ro'yxatga qaytmasdan keyingi javobsiz murojaatga. -->
          <n-button
            v-if="canWrite && store.detail.status === SUPPORT_STATUS.answered && store.nextUnanswered"
            class="support-fade shrink-0"
            type="primary"
            secondary
            icon-placement="right"
            :aria-label="$t('supportRequestsPage.nextUnanswered')"
            :title="store.nextUnanswered.worker || $t('supportRequestsPage.unknownWorker')"
            @click="store.open(store.nextUnanswered.user_id)"
          >
            <template #icon><ArrowRight20Regular /></template>
            <span class="hidden md:inline">{{ $t('supportRequestsPage.nextUnanswered') }}</span>
          </n-button>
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
        <LoadError v-if="store.detailError" @retry="store._show()" />
        <div v-else class="flex flex-col gap-3 p-4" :class="hasAi && 'pb-20'">
          <n-skeleton v-if="!store.detail" class="rounded-2xl!" height="88px" width="60%" />
          <template v-else>
            <!-- Xabar va javoblar vaqt tartibida; id'lar turlicha jadvaldan — kalitda turi ham bor. -->
            <template v-for="message in store.detail.messages" :key="`${message.type}-${message.id}`">
              <div v-if="message.type === 'reply'" class="bubble self-end rounded-br-md bg-[var(--chat-bubble-own-bg)]">
                <div v-if="message.author" class="text-xs leading-4 font-semibold text-[var(--chat-bubble-own-accent)]">
                  {{ message.author }}
                </div>
                <p class="bubble__text text-[var(--chat-bubble-own-text)]">{{ message.text }}</p>
                <div class="text-right text-[11px] leading-4 text-[var(--chat-bubble-own-muted)] tabular-nums">
                  {{ Utils.dateTimeShortLabel(message.created_at) }}
                </div>
              </div>
              <div v-else class="bubble self-start rounded-bl-md bg-[var(--chat-bubble-in-bg)]">
                <p v-if="message.text" class="bubble__text text-textColor0">{{ message.text }}</p>
                <div v-if="message.files.length" class="flex flex-col gap-2">
                  <button
                    v-for="file in message.files"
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
                <n-collapse v-if="message.edits?.length">
                  <n-collapse-item :title="$t('supportRequestsPage.oldTexts')" name="edits">
                    <p
                      v-for="(edit, i) in message.edits"
                      :key="i"
                      class="bubble__text mt-1 border-l-2 border-surface-line pl-3 text-textColor2"
                    >
                      {{ edit.old_text }}
                    </p>
                  </n-collapse-item>
                </n-collapse>
                <div class="text-right text-[11px] leading-4 text-textColor3 tabular-nums">
                  <template v-if="message.edited_at">{{ $t('supportRequestsPage.edited') }} · </template>
                  {{ Utils.dateTimeShortLabel(message.created_at) }}
                </div>
              </div>
            </template>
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
    animation: support-rise 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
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
