<script setup>
  import { computed, h } from 'vue'
  import { UIModal, UIChip, UIYearMonth } from '@/components/index.js'
  import { useUploadReportStore } from '@/store/modules/index.js'
  import { Search24Regular } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'

  // Ochish tarixi (status-log) modal — davr-status o'zgarishlari (ochildi/yopildi/
  // muddat yangilandi) bo'yicha paginatsiyalangan ro'yxat.
  const { t } = i18n.global
  const store = useUploadReportStore()

  const pageCount = computed(() =>
    Math.max(1, Math.ceil(store.statusHistoryTotal / store.statusHistoryParams.per_page))
  )

  // action → o'zbekcha yorliq + badge rangi.
  const actionMeta = (action) => {
    const map = {
      open: { tone: 'green', key: 'open' },
      close: { tone: 'red', key: 'close' },
      deadline_update: { tone: 'amber', key: 'deadlineUpdate' }
    }
    return map[action] ?? { tone: 'neutral', key: action }
  }

  const monthName = (m) => Utils.getMonthNameById(Number(m) || 1) || m

  const columns = computed(() => [
    {
      title: '№',
      key: '_index',
      width: 56,
      align: 'center',
      render: (_row, index) =>
        (store.statusHistoryParams.page - 1) * store.statusHistoryParams.per_page + index + 1
    },
    {
      title: t('uploadReport.statusHistory.columns.organization'),
      key: 'organization_name',
      minWidth: 220,
      ellipsis: { tooltip: true }
    },
    {
      title: t('uploadReport.statusHistory.columns.period'),
      key: 'period',
      width: 150,
      render: (row) => `${monthName(row.month)} ${row.year}`
    },
    {
      title: t('uploadReport.statusHistory.columns.action'),
      key: 'action',
      width: 150,
      align: 'center',
      render: (row) => {
        const m = actionMeta(row.action)
        return h(UIChip, {
          tone: m.tone,
          label: t(`uploadReport.statusHistory.action.${m.key}`)
        })
      }
    },
    {
      title: t('uploadReport.statusHistory.columns.deadline'),
      key: 'deadline',
      width: 150,
      align: 'center',
      render: (row) => (row.deadline ? Utils.dateTimeShortLabel(row.deadline) : '—')
    },
    {
      title: t('uploadReport.statusHistory.columns.causer'),
      key: 'causer_name',
      minWidth: 160,
      ellipsis: { tooltip: true },
      render: (row) => row.causer_name || '—'
    },
    {
      title: t('uploadReport.statusHistory.columns.createdAt'),
      key: 'created_at',
      width: 150,
      render: (row) => Utils.dateTimeShortLabel(row.created_at) ?? ''
    }
  ])
</script>

<template>
  <UIModal
    :width="980"
    height="86vh"
    v-model:visible="store.statusHistoryVisible"
    :title="$t('uploadReport.statusHistory.title')"
  >
    <div class="flex flex-col gap-3" style="height: 100%">
      <div class="shrink-0 flex flex-wrap items-center gap-2">
        <div class="max-w-[160px]">
          <UIYearMonth
            v-model:year="store.statusHistoryParams.year"
            v-model:month="store.statusHistoryParams.month"
            :clearable="true"
            @change="store._changeStatusHistoryFilter()"
          />
        </div>
        <n-input
          v-model:value="store.statusHistoryParams.search"
          :placeholder="$t('uploadReport.statusHistory.search')"
          clearable
          class="flex-1 min-w-[160px]"
          @keyup.enter="store._changeStatusHistoryFilter()"
          @clear="store._changeStatusHistoryFilter()"
        >
          <template #prefix>
            <n-icon><Search24Regular /></n-icon>
          </template>
        </n-input>
      </div>

      <div class="flex-1 min-h-0">
        <n-data-table
          :columns="columns"
          :data="store.statusHistoryRows"
          :loading="store.statusHistoryLoading"
          :bordered="true"
          :single-line="false"
          size="small"
          flex-height
          style="height: 100%"
          :scroll-x="940"
        />
      </div>

      <div class="shrink-0 flex items-center justify-between">
        <span class="text-xs text-secondary">
          {{ $t('uploadReport.statusHistory.total') }}: {{ store.statusHistoryTotal }}
        </span>
        <n-pagination
          :page="store.statusHistoryParams.page"
          :page-count="pageCount"
          :page-size="store.statusHistoryParams.per_page"
          @update:page="store._onStatusHistoryPage"
        />
      </div>
    </div>
  </UIModal>
</template>
