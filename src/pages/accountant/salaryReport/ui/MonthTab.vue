<script setup>
  import { UISheet } from '@/components/index.js'
  import { useAccountStore, useSalaryReportStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import { AppPaths, getOneMonthAgoYearMonth } from '@/utils/index.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const router = useRouter()
  const store = useSalaryReportStore()
  const accStore = useAccountStore()

  const isGroup = (item) => !String(item.type_code ?? '').trim()

  // Excel uslubidagi jadval ustunlari: № / nomi / turi chapda, «Yil boshidan» o'ngda muzlatilgan.
  const columns = computed(() => [
    { key: 'idx', title: '#', width: 48, align: 'center', frozen: 'left' },
    { key: 'type_name', title: t('salaryReport.form.name'), width: 320, align: 'left', frozen: 'left' },
    { key: 'type_code', title: t('salaryReport.form.type'), width: 72, align: 'center', frozen: 'left' },
    ...Array.from({ length: 12 }, (_, i) => ({
      key: String(i + 1),
      title: Utils.getMonthNameById(i + 1),
      group: String(store.params.year ?? '')
    })),
    { key: 'total_year', title: t('salaryReport.form.fromYear'), width: 160, frozen: 'right' }
  ])

  const rows = computed(() =>
    store.list.map((item, idx) => ({
      id: idx,
      item,
      strong: isGroup(item),
      cells: { ...item, idx: idx + 1 }
    }))
  )

  // Oylik hisobotga o'tish (avval oy katagini bosish edi) — endi holat qatoridagi tugma.
  const canOpen = (row, column) => !isGroup(row.item) && /^\d+$/.test(column.key)
  const goPush = (row, column) => {
    router.push({
      path: Utils.routeAccountantPathMaker(AppPaths.MonthReport),
      query: { month: Number(column.key), year: store.params.year, code: row.item.type_code }
    })
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.economistStatementsCode)) return
    if (store.list.length === 0) {
      const oneMonthAgo = getOneMonthAgoYearMonth()
      store.params.year = oneMonthAgo.year
      store.params.month = oneMonthAgo.month
      store._index()
    }
  })
</script>

<template>
  <div class="mt-4">
    <p class="mb-2 text-[13px] leading-5 text-textColor3">
      <b class="font-semibold text-textColor1">{{ $t('salaryReport.form.title') }}</b>
      · {{ $t('salaryReport.form.salaryType') }}
    </p>
    <UISheet
      :columns="columns"
      :rows="rows"
      :loading="store.loading"
      row-label-key="type_name"
      :hint="$t('salaryCategory.sheet.hint')"
    >
      <template #status-actions="{ row, column }">
        <n-button v-if="canOpen(row, column)" size="tiny" type="primary" secondary @click="goPush(row, column)">
          {{ $t('salaryReport.openMonthReport') }}
        </n-button>
      </template>
    </UISheet>
  </div>
</template>
