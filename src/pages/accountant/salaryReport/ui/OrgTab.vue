<script setup>
  import { UISheet } from '@/components/index.js'
  import { useAccountStore, useSalaryReportStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import { AppPaths } from '@/utils/index.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useSalaryReportStore()
  const accStore = useAccountStore()
  const router = useRouter()

  const isGroup = (item) => !String(item.type_code ?? '').trim()

  // Korxona ustunlari API'dagi tartibda (kalit = katak kaliti, qiymat = korxona nomi).
  const orgEntries = computed(() => Object.entries(store.organizationList || {}))

  const columns = computed(() => [
    { key: 'idx', title: '#', width: 48, align: 'center', frozen: 'left' },
    { key: 'type_name', title: t('salaryReport.form.name'), width: 320, align: 'left', frozen: 'left' },
    { key: 'type_code', title: t('salaryReport.form.code'), width: 72, align: 'center', frozen: 'left' },
    ...orgEntries.value.map(([key, name]) => ({ key, title: name, width: 150, group: t('content.organization') })),
    { key: 'total_year', title: t('salaryReport.form.total'), width: 150, frozen: 'right' }
  ])

  const rows = computed(() =>
    store.organizationData.map((item, idx) => ({
      id: idx,
      item,
      strong: isGroup(item),
      cells: { ...item, idx: idx + 1 }
    }))
  )

  // Oylik hisobotga o'tish (avval «Shifr» katagini bosish edi) — endi holat qatoridagi tugma.
  const canOpen = (row) => !isGroup(row.item)
  const goPush = (row) => {
    router.push({
      path: Utils.routeAccountantPathMaker(AppPaths.MonthReport),
      query: { month: store.params.month, year: store.params.year, code: row.item.type_code }
    })
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.economistStatementsCode)) return
    if (store.organizationData.length === 0) {
      store._indexOrg()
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
      <template #status-actions="{ row }">
        <n-button v-if="canOpen(row)" size="tiny" type="primary" secondary @click="goPush(row)">
          {{ $t('salaryReport.openMonthReport') }}
        </n-button>
      </template>
    </UISheet>
  </div>
</template>
