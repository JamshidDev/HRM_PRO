<script setup>
  import { UIChip, UITable } from '@/components/index.js'
  import { useAccountStore, useDeadlineNoticeStore } from '@/store/modules/index.js'
  import { useServerNow } from '@/composables/useServerNow.js'
  import { noticeDate, noticeLeft, noticeStatus, noticeText } from '@/utils/deadlineNotices.js'
  import Utils from '@/utils/Utils.js'
  import UIHelper from '@/utils/UIHelper.js'
  import {
    CheckmarkCircle20Regular,
    Delete20Regular,
    DismissCircle20Regular,
    Edit32Regular
  } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'

  const props = defineProps({
    search: { type: String, default: '' }
  })

  const { t } = i18n.global
  const store = useDeadlineNoticeStore()
  const accStore = useAccountStore()
  // Jadvalda soniya ko'rinmaydi — u faqat daqiqa almashganda qayta chiziladi.
  const clock = useServerNow()
  const now = computed(() => Math.floor(clock.value / 60000) * 60000)

  const page = ref(1)
  const perPage = ref(15)
  watch(
    () => props.search,
    () => (page.value = 1)
  )
  const changePage = (v) => {
    page.value = v.page
    perPage.value = v.per_page
  }

  // Yaqin muddat birinchi, tugaganlari oxirida.
  const filtered = computed(() => {
    const q = (props.search || '').trim().toLowerCase()
    return store.list
      .filter((v) => !q || noticeText(v, i18n.global.locale).toLowerCase().includes(q))
      .sort(
        (a, b) =>
          !noticeLeft(a, now.value) - !noticeLeft(b, now.value) ||
          new Date(a.end_at) - new Date(b.end_at)
      )
  })
  const rows = computed(() =>
    filtered.value.slice((page.value - 1) * perPage.value, page.value * perPage.value)
  )

  const statusTone = {
    active: 'success',
    scheduled: 'brand',
    expired: 'warning',
    finished: 'neutral',
    off: 'error'
  }
  const status = (row) => noticeStatus(row, now.value)

  const leftLabel = (row) => {
    const min = Math.floor(noticeLeft(row, now.value) / 60000)
    if (!min) return '—'
    const parts = [
      ['days', Math.floor(min / 1440)],
      ['hours', Math.floor((min % 1440) / 60)],
      ['minutes', min % 60]
    ]
    const first = parts.findIndex(([, n]) => n)
    return parts
      .slice(first, first + 2)
      .map(([k, n]) => `${n} ${t(`eimzoNotice.${k}`)}`)
      .join(' ')
  }

  const columns = computed(() => [
    { key: 'text', title: t('deadlineNotices.table.text'), minWidth: 280 },
    { key: 'end_at', title: t('deadlineNotices.table.end'), width: 170 },
    { key: 'left', title: t('deadlineNotices.table.left'), width: 150 },
    { key: 'lock', title: t('deadlineNotices.table.lock'), width: 220 },
    { key: 'status', title: t('deadlineNotices.table.status'), width: 150, align: 'center' }
  ])

  const disabled = () => !accStore.checkPermission(accStore.pn.permissionsWrite)
  const actions = computed(() => [
    {
      label: t('content.edit'),
      key: Utils.ActionTypes.edit,
      icon: UIHelper.renderIcon(Edit32Regular),
      disabled,
      action: (row) => store.openEdit(row)
    },
    {
      label: t('deadlineNotices.turnOn'),
      key: 'on',
      icon: UIHelper.renderIcon(CheckmarkCircle20Regular),
      visible: (row) => !row.is_active,
      disabled,
      action: (row) => store._toggle(row)
    },
    {
      label: t('deadlineNotices.turnOff'),
      key: 'off',
      icon: UIHelper.renderIcon(DismissCircle20Regular),
      visible: (row) => row.is_active,
      disabled,
      action: (row) => store._toggle(row)
    },
    {
      label: t('content.delete'),
      key: Utils.ActionTypes.delete,
      icon: UIHelper.renderIcon(Delete20Regular),
      disabled,
      action: (row) => store._delete(row)
    }
  ])
</script>

<template>
  <UITable
    storage-key="admin-deadline-notices"
    :columns="columns"
    :actions="actions"
    :data="rows"
    :loading="store.loading"
    :page="page"
    :per-page="perPage"
    :total="filtered.length"
    @change-page="changePage"
  >
    <template #cell-text="{ row }">{{ noticeText(row, $i18n.locale) }}</template>
    <template #cell-end_at="{ row }">{{ noticeDate(row.end_at) }}</template>
    <template #cell-left="{ row }">
      <span class="tabular-nums">{{ leftLabel(row) }}</span>
    </template>
    <template #cell-lock="{ row }">{{ $t(`deadlineNotices.lock.${row.lock || 'none'}`) }}</template>
    <template #cell-status="{ row }">
      <UIChip :tone="statusTone[status(row)]">
        {{
          $t(`deadlineNotices.status.${status(row)}`)
        }}
      </UIChip>
    </template>
  </UITable>
</template>
