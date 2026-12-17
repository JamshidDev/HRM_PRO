<script setup>
  // «Ko'rish» — BS ta'til limitining to'liq ro'yxati (DAS-21175): dashboarddagi boshqa Detail oynalari
  // kabi UITable + UIUser. Yuqoridagi 3 karta = zona filtri (Jami / Limitdan oshgan / Limitga yaqin).
  import { UIModal, UITable, UIUser } from '@/components/index.js'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import { Search16Regular } from '@vicons/fluent'
  import UnpaidDaysCell from './UnpaidDaysCell.vue'
  import { NEAR_FROM, splitFullName } from './unpaidLeave.js'
  import { toCount } from '../../format.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  const visible = defineModel('visible', { type: Boolean, default: false })
  const store = useDashboardStore()
  const DEBOUNCE_MS = 400

  const loading = ref(false)
  const data = ref(null) // oxirgi javob (year, limit, summary)
  const items = ref([])
  const total = ref(0)
  const overall = ref(null) // qidiruvsiz umumiy ko'rsatkichlar (qidiruvda o'zgarmaydi)
  const page = ref(1)
  const perPage = ref(20)
  const search = ref('')
  const query = ref('') // serverga yuborilgan qidiruv matni
  const zone = ref('all') // all | over | near

  const api = (params) =>
    ApiService.dashboardService
      ._unpaidLeaveUsage({ params: store.appendParams(params) })
      .then((res) => res.data?.data ?? null)

  // Zona filtri backendda yo'q. Ro'yxat doim kunlar bo'yicha kamayib keladi, shuning uchun zona =
  // ro'yxatning bir bo'lagi: «oshgan» = 1..over, «yaqin» = over+1..over+near. Kerakli bo'lak 1–2 ta
  // API sahifasidan olinib kesiladi.
  // BACKEND: `zone=over|near` filtri qo'shilsa, shu bo'lak hisobi o'rniga parametr yuboriladi.
  const loadZone = async () => {
    const sm = overall.value || {}
    const from = zone.value === 'over' ? 0 : sm.over || 0
    const size = zone.value === 'over' ? sm.over || 0 : sm.near || 0
    const start = from + (page.value - 1) * perPage.value
    const end = Math.min(start + perPage.value, from + size)
    if (end <= start) return { list: [], total: size, res: data.value }
    const per = perPage.value
    const p1 = Math.floor(start / per) + 1
    const p2 = Math.floor((end - 1) / per) + 1
    const pages = await Promise.all(
      [...new Set([p1, p2])].map((p) => api({ page: p, per_page: per }))
    )
    const all = pages.flatMap((r) => r?.items || [])
    const offset = start - (p1 - 1) * per
    return { list: all.slice(offset, offset + (end - start)), total: size, res: pages[0] }
  }

  // Ketma-ket so'rovlarda faqat oxirgisining javobi qabul qilinadi.
  let seq = 0
  const load = async () => {
    const id = ++seq
    loading.value = true
    try {
      let out
      if (zone.value === 'all' || !overall.value) {
        const res = await api({ page: page.value, per_page: perPage.value, search: query.value || undefined })
        out = { list: res?.items || [], total: res?.pagination?.total ?? 0, res }
      } else {
        out = await loadZone()
      }
      if (id !== seq) return
      data.value = out.res ?? data.value
      if (!query.value && out.res?.summary) overall.value = out.res.summary
      items.value = out.list
      total.value = out.total
    } catch {
      if (id !== seq) return
      items.value = []
      total.value = 0
    } finally {
      if (id === seq) loading.value = false
    }
  }

  let timer = null
  const runSearch = () => {
    clearTimeout(timer)
    const q = search.value.trim()
    if (q === query.value) return
    query.value = q
    // Qidiruv butun ro'yxat bo'yicha ishlaydi — zona filtri olib tashlanadi.
    if (q) zone.value = 'all'
    page.value = 1
    load()
  }

  // Zona kartasi bosilganda: qidiruv tozalanadi, ro'yxat shu zona bo'yicha.
  const pickZone = (key) => {
    if (zone.value === key && !query.value) return
    clearTimeout(timer)
    zone.value = key
    search.value = ''
    query.value = ''
    page.value = 1
    load()
  }

  // Oyna har ochilganda toza holatdan boshlanadi.
  watch(visible, (v) => {
    if (!v) return
    clearTimeout(timer)
    search.value = ''
    query.value = ''
    zone.value = 'all'
    page.value = 1
    data.value = null
    items.value = []
    total.value = 0
    load()
  })
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(runSearch, DEBOUNCE_MS)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  const changePage = (v) => {
    page.value = v.page
    perPage.value = v.per_page
    load()
  }

  const year = computed(() => data.value?.year ?? new Date().getFullYear())
  const limit = computed(() => data.value?.limit ?? 90)
  const summary = computed(() => {
    const sm = overall.value || {}
    return [
      { key: 'all', label: t('dashboardPage.today.unpaid.total'), short: t('dashboardPage.today.unpaid.totalShort'), value: sm.total, bar: 'ulm-blue', cls: 'text-fig-text-primary' },
      { key: 'over', label: t('dashboardPage.today.unpaid.over', { limit: limit.value }), short: t('dashboardPage.today.unpaid.overShort'), value: sm.over, bar: 'ulm-red', cls: 'text-fig-text-red' },
      { key: 'near', label: t('dashboardPage.today.unpaid.near', { from: NEAR_FROM, to: limit.value - 1 }), short: t('dashboardPage.today.unpaid.nearShort'), value: sm.near, bar: 'ulm-orange', cls: 'ulm-orange-text' }
    ]
  })

  const rows = computed(() =>
    items.value.map((r) => ({ ...r, id: r.worker_id, user: { photo: r.photo, ...splitFullName(r.full_name) } }))
  )

  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 240 },
    { key: 'organization', title: t('content.organization'), width: 180 },
    { key: 'department', title: t('content.department'), width: 160 },
    { key: 'count', title: t('dashboardPage.today.unpaid.colCount'), width: 100, align: 'center' },
    { key: 'days', title: t('dashboardPage.today.unpaid.colDays'), width: 150 }
  ])
</script>

<template>
  <UIModal
    v-model:visible="visible"
    :width="1100"
    height="min(85vh, 760px)"
    :title="$t('dashboardPage.today.unpaid.modalTitle', { year })"
  >
    <div class="flex h-full min-h-0 flex-col gap-3">
      <!-- Umumiy ko'rsatkichlar = zona filtri. Tor ekranda qisqa nom (2 qatorga sinmasin). -->
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="s in summary"
          :key="s.key"
          type="button"
          class="ulm-stat flex cursor-pointer items-center gap-2 rounded-xl bg-fig-bg-secondary px-2 py-2 text-left sm:gap-2.5 sm:px-3"
          :class="zone === s.key && !query && 'ulm-stat--on'"
          :aria-pressed="zone === s.key && !query"
          :disabled="!overall"
          @click="pickZone(s.key)"
        >
          <span class="h-8 w-1 shrink-0 self-stretch rounded-full" :class="s.bar"></span>
          <span class="flex min-w-0 flex-col">
            <span class="truncate text-[12px] leading-4 text-fig-text-tertiary" :title="s.label">
              <span class="sm:hidden">{{ s.short }}</span>
              <span class="hidden sm:inline">{{ s.label }}</span>
            </span>
            <n-skeleton v-if="!overall" height="20px" width="56px" round class="my-0.5" />
            <span v-else class="text-[18px] leading-6 font-bold tabular-nums" :class="s.cls">{{ toCount(s.value ?? 0) }}</span>
          </span>
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <n-input
          v-model:value="search"
          clearable
          size="small"
          class="ulm-search"
          :placeholder="$t('content.search')"
          @keyup.enter="runSearch"
        >
          <template #prefix>
            <n-icon :component="Search16Regular" />
          </template>
        </n-input>
        <span class="text-[12px] text-fig-text-tertiary sm:ml-auto">
          {{ $t('dashboardPage.today.unpaid.subtitle', { year, limit }) }}
        </span>
      </div>

      <div class="min-h-0 flex-1">
        <UITable
          :columns="columns"
          :data="rows"
          row-key="id"
          :loading="loading"
          :page="page"
          :per-page="perPage"
          :total="total"
          :bottom-gap="0"
          storage-key="dashboard-unpaid-leave-v3"
          @change-page="changePage"
        >
          <template #cell-worker="{ row }">
            <UIUser :short="false" :data="row.user" :highlight="query">
              <template #position>
                <span class="w-full truncate text-xs text-textColor3">{{ row.position }}</span>
              </template>
            </UIUser>
          </template>
          <template #cell-days="{ row }">
            <UnpaidDaysCell :days="row.days" :limit="limit" />
          </template>
        </UITable>
      </div>
    </div>
  </UIModal>
</template>

<style scoped>
  .ulm-blue {
    background: var(--fig-icon-blue);
  }
  .ulm-red {
    background: var(--fig-icon-red);
  }
  .ulm-orange {
    background: var(--fig-icon-orange);
  }
  .ulm-orange-text {
    color: var(--fig-chip-amber-text);
  }
  /* Tanlangan zona: ingichka brand chegarasi (hajm o'zgarmasin — chegara doim bor, rangi almashadi). */
  .ulm-stat {
    border: 1px solid transparent;
    transition: border-color 0.15s ease;
  }
  .ulm-stat:not(:disabled):hover {
    border-color: var(--surface-line);
  }
  .ulm-stat.ulm-stat--on {
    border-color: var(--primary-color);
  }
  .ulm-search {
    width: 300px;
    max-width: 100%;
  }
  @media (max-width: 639px) {
    .ulm-search {
      width: 100%;
    }
  }
</style>
