<script setup>
  // «Batafsil» — kasallik varaqasi ochiq xodimlar jadvali: holat filtri, qidiruv, sahifalash.
  import { UIModal, UITable, UIUser, UISegmentTabs } from '@/components/index.js'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import { Search16Regular } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import { AppPaths } from '@/utils/index.js'
  import SickLeaveProgress from './SickLeaveProgress.vue'
  import { useSickLeaveStats } from './useSickLeaveStats.js'
  import i18n from '@/i18n/index.js'

  const props = defineProps({
    // Oyna ochilgandagi holat filtri: open | expiring | overdue.
    status: { type: String, default: 'open' }
  })
  const visible = defineModel('visible', { type: Boolean, default: false })

  const { t } = i18n.global
  const store = useDashboardStore()
  const router = useRouter()
  const DEBOUNCE_MS = 400

  const loading = ref(false)
  const data = ref(null)
  const page = ref(1)
  const perPage = ref(10)
  const search = ref('')
  const query = ref('')
  const tab = ref('open')

  // Ketma-ket so'rovlarda faqat oxirgisining javobi qabul qilinadi.
  let seq = 0
  const load = () => {
    const id = ++seq
    loading.value = true
    const params = store.appendParams({
      page: page.value,
      per_page: perPage.value,
      status: tab.value,
      search: query.value || undefined
    })
    ApiService.dashboardService
      ._sickLeaves({ params })
      .then((res) => id === seq && (data.value = res.data?.data ?? null))
      .catch(() => id === seq && (data.value = null))
      .finally(() => id === seq && (loading.value = false))
  }

  let timer = null
  const runSearch = () => {
    clearTimeout(timer)
    const q = search.value.trim()
    if (q === query.value) return
    query.value = q
    page.value = 1
    load()
  }
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(runSearch, DEBOUNCE_MS)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  // Har ochilishda toza holat, karta bergan filtr bilan.
  watch(visible, (v) => {
    if (!v) return
    clearTimeout(timer)
    search.value = ''
    query.value = ''
    page.value = 1
    tab.value = props.status
    data.value = null
    load()
  })
  watch(tab, () => {
    if (!visible.value) return
    page.value = 1
    load()
  })

  const stats = useSickLeaveStats(data)
  const tabs = computed(() => {
    const sm = data.value?.summary || {}
    return [
      { id: 'open', name: `${t('dashboardPage.sickLeave.all')} · ${sm.open ?? 0}` },
      { id: 'expiring', name: `${t('dashboardPage.sickLeave.expiring')} · ${sm.expiring ?? 0}` },
      { id: 'overdue', name: `${t('dashboardPage.sickLeave.overdue')} · ${sm.overdue ?? 0}` }
    ]
  })

  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 240 },
    { key: 'organization', title: t('content.organization'), minWidth: 180, ellipsis: true },
    { key: 'department', title: t('content.department'), minWidth: 160, ellipsis: true },
    { key: 'from_date', title: t('dashboardPage.sickLeave.fromDate'), width: 120, align: 'center' },
    { key: 'progress', title: t('dashboardPage.sickLeave.duration', { max: data.value?.max_days ?? 126 }), width: 170 }
  ])

  const changePage = (v) => {
    page.value = v.page
    perPage.value = v.per_page
    load()
  }

  const openProfile = (row) => {
    visible.value = false
    router.push({ path: `${AppPaths.Hrm}${AppPaths.WorkerProfile}`, query: { id: row.uuid } })
  }
</script>

<template>
  <UIModal v-model:visible="visible" :width="1040" :title="$t('dashboardPage.sickLeave.modalTitle')">
    <div class="flex flex-col gap-3">
      <div class="grid grid-cols-2 gap-2 md:grid-cols-4">
        <div v-for="s in stats" :key="s.key" class="flex min-w-0 items-center gap-2.5 rounded-xl bg-fig-bg-secondary px-3 py-2">
          <span class="h-8 w-1 shrink-0 rounded-full" :style="{ background: `var(${s.token})` }"></span>
          <div class="flex min-w-0 flex-col">
            <span class="truncate text-[11px] leading-4 text-fig-text-tertiary" :title="s.label">{{ s.label }}</span>
            <n-skeleton v-if="!data" height="20px" width="48px" round class="my-0.5" />
            <span v-else class="text-[18px] leading-6 font-bold tabular-nums" :class="s.cls">{{ s.value }}</span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <UISegmentTabs v-model="tab" :tabs="tabs" size="sm" />
        <n-input
          v-model:value="search"
          clearable
          size="small"
          class="slm-search md:ml-auto"
          :placeholder="$t('content.search')"
          @keyup.enter="runSearch"
        >
          <template #prefix>
            <n-icon :component="Search16Regular" />
          </template>
        </n-input>
      </div>

      <p class="text-[12px] leading-4 text-fig-text-tertiary">
        {{ $t('dashboardPage.sickLeave.hint', { max: data?.max_days ?? 126, n: data?.expiring_days ?? 4 }) }}
      </p>

      <UITable
        :columns="columns"
        :data="data?.items || []"
        :loading="loading"
        :page="page"
        :per-page="perPage"
        :total="data?.pagination?.total ?? 0"
        :bottom-gap="0"
        auto-height
        @change-page="changePage"
      >
        <template #cell-worker="{ row }">
          <UIUser
            :short="false"
            :highlight="query"
            :data="{
              photo: row.photo,
              lastName: row.last_name,
              firstName: row.first_name,
              middleName: row.middle_name,
              position: row.position
            }"
            @on-click-full-name="openProfile(row)"
          />
        </template>
        <template #cell-organization="{ row }">
          <span class="text-[13px]">{{ row.organization }}</span>
        </template>
        <template #cell-department="{ row }">
          <span class="text-[13px]">{{ row.department }}</span>
        </template>
        <template #cell-from_date="{ row }">
          <span class="text-[13px] tabular-nums">{{ Utils.timeOnlyDate(row.from_date) }}</span>
        </template>
        <template #cell-progress="{ row }">
          <SickLeaveProgress
            :days="row.days"
            :left="row.left"
            :max-days="data?.max_days"
            :expiring-days="data?.expiring_days"
          />
        </template>
      </UITable>
    </div>
  </UIModal>
</template>

<style scoped>
  .sl-orange-text {
    color: color-mix(in srgb, var(--fig-icon-orange) 75%, #000);
  }
  .slm-search {
    width: 280px;
    max-width: 100%;
  }
  @media (max-width: 767px) {
    .slm-search {
      width: 100%;
    }
  }
</style>
