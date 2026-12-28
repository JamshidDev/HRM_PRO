<script setup>
  import dayjs from 'dayjs'
  import {
    Attach16Regular,
    BuildingMultiple20Regular,
    Dismiss16Regular,
    TextBulletListSquareEdit20Regular
  } from '@vicons/fluent'
  import { NoDataPicture, UISearchInput, UISegmentTabs } from '@/components/index.js'
  import { SUPPORT_STATUS, useSupportRequestStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import LoadError from './LoadError.vue'
  import NewBadge from './NewBadge.vue'
  import OrganizationList from './OrganizationList.vue'
  import SelectionBar from './SelectionBar.vue'
  import StatusChip from './StatusChip.vue'
  import WorkerAvatar from './WorkerAvatar.vue'

  defineProps({ canWrite: { type: Boolean, default: false } })

  const { t } = i18n.global
  const store = useSupportRequestStore()

  const tabs = computed(() => [
    { id: 0, name: t('content.all') },
    { id: SUPPORT_STATUS.new, name: t('supportRequestsPage.status.new'), badge: newTotal.value || undefined },
    { id: SUPPORT_STATUS.viewed, name: t('supportRequestsPage.status.viewed'), badge: store.unansweredTotal || undefined },
    { id: SUPPORT_STATUS.answered, name: t('supportRequestsPage.status.answered') }
  ])

  const orgName = (v) => v.name || t('supportRequestsPage.noOrganization')
  const orgNames = computed(
    () => new Map(store.organizations.map((v) => [v.organization_id, orgName(v)]))
  )

  // Tor ekranda korxonalar ustuni o'rniga — xuddi shu ro'yxat popover'da.
  const orgOpen = ref(false)
  const selectedOrg = computed(() => {
    const id = store.params.organization_id
    if (id === null) return null
    return store.organizations.find((v) => (v.organization_id ?? 0) === id) ?? { name: '', new_count: 0 }
  })

  // «Yangi» tabidagi son — tanlangan korxonaniki, «Barchasi»da umumiysi.
  const newTotal = computed(
    () => selectedOrg.value?.new_count ?? store.organizations.reduce((a, v) => a + v.new_count, 0)
  )

  const selectedIndex = computed(() => {
    const i = store.list.findIndex((v) => v.user_id === store.selectedId)
    return i < 0 ? null : i
  })

  // Yangi sahifa / filtr natijasi yuqoridan o'qiladi.
  const scrollRef = ref(null)
  watch(
    () => store.listVersion,
    () => scrollRef.value?.scrollTo({ top: 0 })
  )

  // «Keyingisi» bosilganda tanlangan qator ko'rinib tursin.
  watch(
    () => store.selectedId,
    async () => {
      await nextTick()
      scrollRef.value?.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  )

  // Bugun — soat, kecha — «Kecha», undan oldin — sana.
  const timeLabel = (value) => {
    const d = dayjs(value)
    if (d.isSame(dayjs(), 'day')) return d.format('HH:mm')
    if (d.isSame(dayjs().subtract(1, 'day'), 'day')) return t('liveChatPage.yesterday')
    return d.format('DD.MM.YYYY')
  }

  const oneOrg = computed(() => store.params.organization_id !== null)

  // Eng eski javobsiz xabar necha kundan beri kutyapti (to'liq sutka).
  const waitDays = (v) => (v.waiting_since ? Math.max(0, dayjs().diff(v.waiting_since, 'day')) : 0)
  const LATE_DAYS = 3
  const waitClass = (v) => {
    const days = waitDays(v)
    if (!days) return 'text-textColor3'
    return ['font-medium', days >= LATE_DAYS ? 'text-fig-text-red' : 'text-fig-chip-amber-text']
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
        class="skip-format min-w-0 flex-1"
        :placeholder="$t('supportRequestsPage.search')"
        @update:value="onSearch"
      />
      <n-popover
        v-model:show="orgOpen"
        trigger="click"
        placement="bottom-end"
        :show-arrow="false"
        class="rounded-2xl! p-0!"
      >
        <template #trigger>
          <n-button
            class="size-9! shrink-0 xl:hidden!"
            secondary
            circle
            :type="selectedOrg ? 'primary' : 'default'"
            :title="$t('supportRequestsPage.organizations')"
            :aria-label="$t('supportRequestsPage.organizations')"
          >
            <template #icon><n-icon size="20"><BuildingMultiple20Regular /></n-icon></template>
          </n-button>
        </template>
        <div class="support-grid w-[320px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl">
          <OrganizationList class="flex h-[min(480px,60vh)]" @pick="orgOpen = false" />
        </div>
      </n-popover>
    </div>
    <!-- Tanlangan korxona: faqat tanlanganda qator egallaydi. -->
    <div v-if="selectedOrg" class="grid-tool xl:hidden!">
      <n-icon size="18" class="shrink-0 text-primary"><BuildingMultiple20Regular /></n-icon>
      <span class="min-w-0 flex-1 truncate text-[13px] font-medium text-textColor0" :title="orgName(selectedOrg)">{{
        orgName(selectedOrg)
      }}</span>
      <n-button
        class="-mr-1.5!"
        quaternary
        circle
        size="small"
        :title="$t('supportRequestsPage.allOrganizations')"
        :aria-label="$t('supportRequestsPage.allOrganizations')"
        @click="store.selectOrganization(null)"
      >
        <template #icon><Dismiss16Regular /></template>
      </n-button>
    </div>
    <div class="grid-tool overflow-x-auto [scrollbar-width:none]">
      <UISegmentTabs :tabs="tabs" size="sm" :model-value="store.params.status" @update:model-value="onStatus" />
    </div>

    <div ref="scrollRef" class="min-h-0 flex-1 overflow-y-auto">
      <LoadError v-if="store.listError" @retry="store._index()" />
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
      <div v-else class="support-rows">
        <SelectionBar :index="selectedIndex" />
        <!-- Filtr almashsa ro'yxat qaytadan chiqadi; fonda kelgan yangi qator esa joyiga suriladi. -->
        <TransitionGroup
          :key="store.listVersion"
          name="support-row"
          tag="div"
          appear
          class="relative transition-opacity duration-200"
          :class="store.loading && 'opacity-50'"
        >
          <button
            v-for="(item, i) in store.list"
            :key="item.user_id"
            type="button"
            class="request-item grid-item grid-press"
            :class="store.selectedId === item.user_id && 'is-selected'"
            :style="{ '--i': Math.min(i, 10) }"
            :aria-pressed="store.selectedId === item.user_id"
            @click="store.open(item.user_id)"
          >
            <WorkerAvatar :name="item.worker" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="flex items-baseline gap-2">
                <span
                  class="min-w-0 flex-1 truncate text-sm leading-5"
                  :class="item.status === SUPPORT_STATUS.new ? 'font-semibold text-textColor0' : 'text-textColor1'"
                >{{ item.worker || $t('supportRequestsPage.unknownWorker') }}</span>
                <span
                  class="shrink-0 text-xs tabular-nums"
                  :class="waitClass(item)"
                  :title="Utils.dateTimeShortLabel(item.waiting_since || item.last_at)"
                >{{
                  waitDays(item)
                    ? $t('supportRequestsPage.waiting', { n: waitDays(item) })
                    : timeLabel(item.last_at)
                }}</span>
              </span>
              <!-- Bitta korxona tanlanganda uning nomi har qatorda takrorlanmaydi, o'rniga matn ikki qator. -->
              <span class="flex items-end gap-2">
                <span
                  class="min-w-0 flex-1 text-[13px] leading-[18px]"
                  :class="[
                    oneOrg ? 'line-clamp-2 min-h-9 break-words' : 'truncate',
                    item.status === SUPPORT_STATUS.new ? 'text-textColor1' : 'text-textColor3',
                    !item.last_text && 'italic'
                  ]"
                >{{ item.last_text || $t('supportRequestsPage.onlyFiles') }}</span>
                <span v-if="oneOrg" class="flex h-5 shrink-0 items-center gap-2 text-xs text-textColor3">
                  <span v-if="item.files_count" class="flex items-center gap-0.5 tabular-nums">
                    <n-icon size="14"><Attach16Regular /></n-icon>{{ item.files_count }}
                  </span>
                  <NewBadge v-if="item.new_count > 1" :count="item.new_count" soft />
                  <StatusChip :status="item.status" />
                </span>
              </span>
              <span v-if="!oneOrg" class="flex h-5 items-center gap-2 text-xs text-textColor3">
                <span class="min-w-0 flex-1 truncate">{{
                  orgNames.get(item.organization_id) || $t('supportRequestsPage.noOrganization')
                }}</span>
                <span v-if="item.files_count" class="flex shrink-0 items-center gap-0.5 tabular-nums">
                  <n-icon size="14"><Attach16Regular /></n-icon>{{ item.files_count }}
                </span>
                <NewBadge v-if="item.new_count > 1" :count="item.new_count" soft />
                <StatusChip class="shrink-0" :status="item.status" />
              </span>
            </span>
          </button>
        </TransitionGroup>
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
