<script setup>
  import { Attach16Regular } from '@vicons/fluent'
  import { NoDataPicture, UISearchInput, UISegmentTabs } from '@/components/index.js'
  import { SUPPORT_STATUS, useSupportRequestStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import StatusChip from './StatusChip.vue'

  const { t } = i18n.global
  const store = useSupportRequestStore()

  const tabs = computed(() => [
    { id: 0, name: t('content.all') },
    { id: SUPPORT_STATUS.new, name: t('supportRequestsPage.status.new') },
    { id: SUPPORT_STATUS.viewed, name: t('supportRequestsPage.status.viewed') },
    { id: SUPPORT_STATUS.answered, name: t('supportRequestsPage.status.answered') }
  ])

  const onStatus = (id) => {
    store.params.status = id
    store.reload()
  }

  let timer = null
  const onSearch = () => {
    clearTimeout(timer)
    timer = setTimeout(() => store.reload(), 500)
  }
  onBeforeUnmount(() => clearTimeout(timer))

  const pageCount = computed(() => Math.ceil(store.total / store.params.per_page))
  const onPage = (page) => {
    store.params.page = page
    store._index()
  }
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="flex shrink-0 flex-col gap-3 border-b border-surface-line p-3">
      <UISearchInput
        v-model:value="store.params.search"
        :placeholder="$t('supportRequestsPage.search')"
        @update:value="onSearch"
      />
      <UISegmentTabs :tabs="tabs" size="sm" :model-value="store.params.status" @update:model-value="onStatus" />
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto p-2">
      <div v-if="store.listError" class="flex flex-col items-center gap-3 py-16">
        <span class="text-sm text-textColor2">{{ $t('supportRequestsPage.loadError') }}</span>
        <n-button size="small" @click="store._index()">{{ $t('content.retry') }}</n-button>
      </div>
      <template v-else-if="store.loading && !store.list.length">
        <n-skeleton v-for="i in 6" :key="i" class="mb-2 rounded-xl!" height="76px" />
      </template>
      <NoDataPicture
        v-else-if="!store.list.length"
        :title="$t('supportRequestsPage.empty')"
        hint=""
      />
      <div v-else class="flex flex-col gap-1 transition-opacity" :class="store.loading && 'opacity-60'">
        <button
          v-for="item in store.list"
          :key="item.id"
          type="button"
          class="flex w-full cursor-pointer flex-col gap-1 rounded-xl px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary"
          :class="store.selectedId === item.id ? 'bg-fig-chip-brand' : 'hover:bg-surface-ground'"
          @click="store.open(item.id)"
        >
          <span class="flex w-full items-center gap-2">
            <span
              class="min-w-0 flex-1 truncate text-sm text-textColor1"
              :class="item.status === SUPPORT_STATUS.new ? 'font-bold' : 'font-medium'"
            >{{ item.worker || $t('supportRequestsPage.unknownWorker') }}</span>
            <StatusChip :status="item.status" />
          </span>
          <span class="line-clamp-2 text-sm break-words text-textColor2">{{
            item.text || $t('supportRequestsPage.onlyFiles')
          }}</span>
          <span class="flex items-center gap-2 text-xs text-textColor3">
            {{ Utils.dateTimeShortLabel(item.created_at) }}
            <span v-if="item.files_count" class="flex items-center gap-0.5">
              <n-icon size="14"><Attach16Regular /></n-icon>{{ item.files_count }}
            </span>
          </span>
        </button>
      </div>
    </div>

    <div v-if="pageCount > 1" class="flex shrink-0 justify-center border-t border-surface-line p-2">
      <n-pagination
        size="small"
        :page="store.params.page"
        :page-count="pageCount"
        :page-slot="5"
        @update:page="onPage"
      />
    </div>
  </div>
</template>
