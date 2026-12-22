<script setup>
  import dayjs from 'dayjs'
  import { Attach16Regular, TextBulletListSquareEdit20Regular } from '@vicons/fluent'
  import { NoDataPicture, UISearchInput, UISegmentTabs } from '@/components/index.js'
  import { SUPPORT_STATUS, useSupportRequestStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import StatusChip from './StatusChip.vue'
  import WorkerAvatar from './WorkerAvatar.vue'

  defineProps({ canWrite: { type: Boolean, default: false } })

  const { t } = i18n.global
  const store = useSupportRequestStore()

  const tabs = computed(() => [
    { id: 0, name: t('content.all') },
    { id: SUPPORT_STATUS.new, name: t('supportRequestsPage.status.new') },
    { id: SUPPORT_STATUS.viewed, name: t('supportRequestsPage.status.viewed') },
    { id: SUPPORT_STATUS.answered, name: t('supportRequestsPage.status.answered') }
  ])

  const orgName = (v) => v.name || t('supportRequestsPage.noOrganization')
  const orgNames = computed(
    () => new Map(store.organizations.map((v) => [v.organization_id, orgName(v)]))
  )
  const newTotal = computed(() => store.organizations.reduce((a, v) => a + v.new_count, 0))

  // 0 — korxonasiz murojaatlar (backend shartnomasi), -1 — barchasi.
  const ALL = -1
  const orgOptions = computed(() => [
    { value: ALL, label: t('supportRequestsPage.allOrganizations'), fresh: newTotal.value },
    ...store.organizations.map((v) => ({
      value: v.organization_id ?? 0,
      label: orgName(v),
      fresh: v.new_count
    }))
  ])

  const renderOrg = (o) =>
    h('div', { class: 'flex items-center gap-2' }, [
      h('span', { class: 'min-w-0 truncate' }, o.label),
      o.fresh
        ? h(
            'span',
            { class: 'shrink-0 rounded-full bg-primary px-1.5 text-[11px] leading-[18px] font-semibold text-white' },
            o.fresh
          )
        : null
    ])

  // Bugun — soat, kecha — «Kecha», undan oldin — sana.
  const timeLabel = (value) => {
    const d = dayjs(value)
    if (d.isSame(dayjs(), 'day')) return d.format('HH:mm')
    if (d.isSame(dayjs().subtract(1, 'day'), 'day')) return t('liveChatPage.yesterday')
    return d.format('DD.MM.YYYY')
  }

  const onStatus = (id) => {
    store.params.status = Number(id)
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
  <div class="min-h-0 flex-col">
    <div class="grid-head">
      <h1 class="m-0 truncate text-lg leading-6 font-semibold text-textColor0">
        {{ $t('supportRequestsPage.name') }}
      </h1>
      <span
        v-if="newTotal"
        class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white"
        :title="$t('supportRequestsPage.status.new')"
      >{{ newTotal }}</span>
      <n-tooltip v-if="canWrite" trigger="hover">
        <template #trigger>
          <n-button
            class="-mr-2! ml-auto!"
            quaternary
            circle
            :aria-label="$t('supportRequestsPage.manageTemplates')"
            @click="store.templatesVisible = true"
          >
            <template #icon><TextBulletListSquareEdit20Regular /></template>
          </n-button>
        </template>
        {{ $t('supportRequestsPage.manageTemplates') }}
      </n-tooltip>
    </div>
    <div class="grid-tool">
      <UISearchInput
        v-model:value="store.params.search"
        :placeholder="$t('supportRequestsPage.search')"
        @update:value="onSearch"
      />
    </div>
    <!-- Tor ekranda korxonalar ustuni o'rniga tanlagich. -->
    <div class="grid-tool xl:hidden!">
      <n-select
        :value="store.params.organization_id ?? ALL"
        :options="orgOptions"
        :render-label="renderOrg"
        :loading="store.orgLoading"
        :aria-label="$t('supportRequestsPage.allOrganizations')"
        filterable
        @update:value="(v) => store.selectOrganization(v === ALL ? null : v)"
      />
    </div>
    <div class="grid-tool overflow-x-auto [scrollbar-width:none]">
      <UISegmentTabs :tabs="tabs" size="sm" :model-value="store.params.status" @update:model-value="onStatus" />
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto">
      <div v-if="store.listError" class="flex flex-col items-center gap-3 px-6 py-16">
        <span class="text-center text-sm text-textColor2">{{ $t('supportRequestsPage.loadError') }}</span>
        <n-button size="small" @click="store._index()">{{ $t('content.retry') }}</n-button>
      </div>
      <template v-else-if="store.loading && !store.list.length">
        <div v-for="i in 6" :key="i" class="grid-item">
          <n-skeleton circle :width="40" :height="40" />
          <div class="flex flex-1 flex-col gap-2">
            <n-skeleton round :height="12" width="55%" />
            <n-skeleton round :height="12" width="90%" />
            <n-skeleton round :height="10" width="40%" />
          </div>
        </div>
      </template>
      <NoDataPicture v-else-if="!store.list.length" :title="$t('supportRequestsPage.empty')" hint="" />
      <div v-else class="transition-opacity" :class="store.loading && 'opacity-60'">
        <button
          v-for="item in store.list"
          :key="item.id"
          type="button"
          class="request-item grid-item grid-press"
          :class="store.selectedId === item.id && 'is-selected'"
          :aria-pressed="store.selectedId === item.id"
          @click="store.open(item.id)"
        >
          <WorkerAvatar :name="item.worker" />
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="flex items-baseline gap-2">
              <span
                class="min-w-0 flex-1 truncate text-sm leading-5 text-textColor0"
                :class="item.status === SUPPORT_STATUS.new ? 'font-semibold' : 'font-medium'"
              >{{ item.worker || $t('supportRequestsPage.unknownWorker') }}</span>
              <span class="shrink-0 text-xs text-textColor3 tabular-nums">{{ timeLabel(item.created_at) }}</span>
            </span>
            <span
              class="truncate text-[13px] leading-[18px]"
              :class="[
                item.status === SUPPORT_STATUS.new ? 'text-textColor1' : 'text-textColor3',
                !item.text && 'italic'
              ]"
            >{{ item.text || $t('supportRequestsPage.onlyFiles') }}</span>
            <span class="flex h-5 items-center gap-2 text-xs text-textColor3">
              <span class="min-w-0 flex-1 truncate">{{
                orgNames.get(item.organization_id) || $t('supportRequestsPage.noOrganization')
              }}</span>
              <span v-if="item.files_count" class="flex shrink-0 items-center gap-0.5 tabular-nums">
                <n-icon size="14"><Attach16Regular /></n-icon>{{ item.files_count }}
              </span>
              <StatusChip class="shrink-0" :status="item.status" />
            </span>
          </span>
        </button>
      </div>
    </div>

    <div v-if="pageCount > 1" class="grid-foot justify-center">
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
