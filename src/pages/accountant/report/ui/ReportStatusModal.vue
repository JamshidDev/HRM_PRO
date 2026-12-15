<script setup>
  import { computed, h } from 'vue'
  import { NIcon } from 'naive-ui'
  import { UIChip, UIModal, UITable, UIYearMonth } from '@/components/index.js'
  import { useUploadReportStore } from '@/store/modules/index.js'
  import {
    Search24Regular,
    ArrowDownload20Regular,
    Checkmark16Filled,
    Dismiss16Filled
  } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useUploadReportStore()

  // Qidiruv bo'yicha filtrlangan korxonalar (nomi bo'yicha, front-side).
  const filteredRows = computed(() => {
    const q = (store.reportStatusSearch || '').trim().toLowerCase()
    if (!q) return store.reportStatusRows
    return store.reportStatusRows.filter((r) => (r.name || '').toLowerCase().includes(q))
  })

  // Tur nomlari — summary tartibida (id 1..4).
  const typeCols = computed(() => store.reportStatusSummary.map((s) => ({ id: s.id, type: s.type })))

  // Bir tur uchun hujayra: yuklangan soni (badge) + tasdiqlangan ✓/✗.
  const renderStatCell = (row, typeId) => {
    const s = (row.stats || []).find((x) => x.id === typeId)
    const count = s?.uploaded_count ?? 0
    const confirmed = s?.confirmed ?? false
    // Yuklanmagan — katak bo'sh (loyiha qoidasi: «—» qo'yilmaydi; «Jami» ustunida 0 / 4 ko'rinadi).
    if (count === 0) return null
    return h('div', { class: 'flex items-center justify-center gap-1' }, [
      h(UIChip, { tone: confirmed ? 'green' : 'brand', compact: true, label: String(count) }),
      h(
        NIcon,
        {
          size: 16,
          class: confirmed ? 'text-green-500' : 'text-gray-300'
        },
        () => h(confirmed ? Checkmark16Filled : Dismiss16Filled)
      )
    ])
  }

  // Kartalar: jami korxona (total_orgs, bo'lmasa yuklagan + yuklamagan); foiz — yuklaganlar ulushi.
  const totalOf = (s) => store.reportStatusTotalOrgs || (s.uploaded_orgs || 0) + (s.not_uploaded_orgs || 0)
  const percentOf = (s) => (totalOf(s) ? Math.round(((s.uploaded_orgs || 0) / totalOf(s)) * 100) : 0)

  const columns = computed(() => {
    const cols = [
      {
        title: t('uploadReport.reportStatus.organization'),
        key: 'name',
        minWidth: 260,
        ellipsis: { tooltip: true }
      }
    ]
    for (const tc of typeCols.value) {
      cols.push({
        title: tc.type,
        key: `type_${tc.id}`,
        align: 'center',
        width: 130,
        render: (row) => renderStatCell(row, tc.id)
      })
    }
    cols.push({
      title: t('uploadReport.reportStatus.overall'),
      key: 'uploaded_types',
      align: 'center',
      width: 90,
      render: (row) =>
        h(UIChip, {
          tone: row.uploaded_types >= typeCols.value.length ? 'green' : 'neutral',
          compact: true,
          label: `${row.uploaded_types} / ${typeCols.value.length}`
        })
    })
    return cols
  })
</script>

<template>
  <UIModal
    :width="1000"
    height="min(85vh, 720px)"
    v-model:visible="store.reportStatusVisible"
    :title="$t('uploadReport.reportStatus.title')"
  >
    <!-- Oyna balandligi qat'iy: jadval qolgan joyni egallaydi va o'zi skroll bo'ladi (qidiruv / yuklanish
         paytida oyna o'lchami o'zgarmaydi). -->
    <div class="flex h-full min-h-0 flex-col gap-3">
      <!-- Xulosa — 4 tur bir qatorda, butun kenglik bo'ylab (dashboard kartalari bilan bir xil ko'rinish) -->
      <div class="grid shrink-0 grid-cols-2 gap-3 md:grid-cols-4">
        <template v-if="!store.reportStatusSummary.length">
          <n-skeleton v-for="i in 4" :key="i" height="86px" :sharp="false" class="!rounded-2xl" />
        </template>
        <div
          v-for="s in store.reportStatusSummary"
          :key="s.id"
          class="flex min-w-0 flex-col gap-2 rounded-2xl border border-surface-line px-3 pt-2.5 pb-2"
        >
          <div class="flex items-start justify-between gap-2">
            <p class="min-w-0 flex-1 truncate text-[13px] leading-[18px] font-medium text-fig-text-tertiary">
              {{ s.type }}
            </p>
            <p class="shrink-0 whitespace-nowrap">
              <span class="text-[18px] leading-[22px] font-semibold text-fig-text-primary">{{ s.uploaded_orgs }}</span>
              <span class="text-[12px] text-fig-text-tertiary"> / {{ totalOf(s) }}</span>
            </p>
          </div>
          <n-progress
            type="line"
            :percentage="percentOf(s)"
            :height="6"
            :border-radius="6"
            color="var(--fig-icon-green)"
            rail-color="rgba(148,163,184,0.25)"
            :show-indicator="false"
          />
          <div class="flex items-center justify-between gap-1 whitespace-nowrap text-[12px] leading-4 text-fig-text-tertiary">
            <span class="flex items-center gap-1">
              <span class="inline-block h-1.5 w-1.5 rounded-full bg-red-500"></span>
              {{ $t('uploadReport.reportStatus.notUploaded') }}:
              <span class="font-semibold text-fig-text-primary">{{ s.not_uploaded_orgs }}</span>
            </span>
            <span class="flex items-center gap-1">
              <span class="inline-block h-1.5 w-1.5 rounded-full bg-green-500"></span>
              {{ $t('uploadReport.reportStatus.confirmed') }}:
              <span class="font-semibold text-fig-text-primary">{{ s.confirmed_orgs }}</span>
            </span>
          </div>
        </div>
      </div>

      <!-- Davr tanlash + qidiruv + eksport -->
      <div class="flex shrink-0 items-center gap-2">
        <div class="w-[170px] shrink-0">
          <UIYearMonth
            v-model:year="store.reportStatusPeriod.year"
            v-model:month="store.reportStatusPeriod.month"
            :clearable="false"
            :disabled="store.reportStatusLoading"
            @change="store._changeReportPeriod()"
          />
        </div>
        <n-input
          v-model:value="store.reportStatusSearch"
          :placeholder="$t('uploadReport.reportStatus.search')"
          clearable
          class="flex-1"
        >
          <template #prefix>
            <n-icon><Search24Regular /></n-icon>
          </template>
        </n-input>
        <n-button
          type="success"
          :loading="store.reportStatusExporting"
          :disabled="store.reportStatusLoading || store.reportStatusRows.length === 0"
          @click="store._exportReportStatus()"
        >
          {{ $t('uploadReport.reportStatus.export') }}
          <template #icon>
            <ArrowDownload20Regular />
          </template>
        </n-button>
      </div>

      <!-- Jadval — loyihaning umumiy jadvali (UITable), qolgan joyni to'liq egallaydi -->
      <div class="report-status-table min-h-0 flex-1">
        <UITable :columns="columns" :data="filteredRows" :loading="store.reportStatusLoading" row-key="id" />
      </div>
    </div>
  </UIModal>
</template>

<style scoped>
  /* UITable sahifa uchun min-balandlik qo'yadi — oynada esa u aniq qolgan joyga sig'ishi kerak. */
  .report-status-table :deep(.ui-table__wrapper) {
    min-height: 0;
  }
</style>
