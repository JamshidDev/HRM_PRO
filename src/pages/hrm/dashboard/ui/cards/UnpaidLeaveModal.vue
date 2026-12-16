<script setup>
  // «Ko'rish» — BS ta'til limitining to'liq ro'yxati: qidiruv va sahifalash bilan.
  import { UIModal } from '@/components/index.js'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import { Search16Regular } from '@vicons/fluent'
  import UnpaidLeaveRow from './UnpaidLeaveRow.vue'
  import { toCount } from '../../format.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  const visible = defineModel('visible', { type: Boolean, default: false })
  const store = useDashboardStore()
  const PER_PAGE = 20
  const DEBOUNCE_MS = 400

  const loading = ref(false)
  const data = ref(null)
  const overall = ref(null) // qidiruvsiz umumiy ko'rsatkichlar (qidiruvda o'zgarmaydi)
  const page = ref(1)
  const search = ref('')
  const query = ref('') // serverga yuborilgan qidiruv matni
  const listRef = ref(null)

  // Ketma-ket so'rovlarda faqat oxirgisining javobi qabul qilinadi.
  let seq = 0
  const load = () => {
    const id = ++seq
    loading.value = true
    const params = store.appendParams({ page: page.value, per_page: PER_PAGE, search: query.value || undefined })
    ApiService.dashboardService
      ._unpaidLeaveUsage({ params })
      .then((res) => {
        if (id !== seq) return
        data.value = res.data?.data ?? null
        if (!query.value) overall.value = data.value?.summary ?? null
        listRef.value?.scrollTo({ top: 0 })
      })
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

  // Oyna har ochilganda toza holatdan boshlanadi.
  watch(visible, (v) => {
    if (!v) return
    clearTimeout(timer)
    search.value = ''
    query.value = ''
    page.value = 1
    data.value = null
    load()
  })
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(runSearch, DEBOUNCE_MS)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  // Tor ekranda soddalashtirilgan sahifalash va qisqa qator.
  const mq = window.matchMedia('(max-width: 639px)')
  const isMobile = ref(mq.matches)
  const onMq = (e) => (isMobile.value = e.matches)
  mq.addEventListener('change', onMq)
  onBeforeUnmount(() => mq.removeEventListener('change', onMq))

  const firstLoad = computed(() => loading.value && !data.value)
  const limit = computed(() => data.value?.limit ?? 90)
  const total = computed(() => data.value?.pagination?.total ?? 0)
  const items = computed(() => data.value?.items || [])
  const summary = computed(() => {
    const sm = overall.value || {}
    return [
      { key: 'total', label: t('dashboardPage.today.unpaid.total'), value: toCount(sm.total ?? 0), bar: 'ulm-blue', cls: 'text-fig-text-primary' },
      { key: 'over', label: t('dashboardPage.today.unpaid.over', { limit: limit.value }), value: toCount(sm.over ?? 0), bar: 'ulm-red', cls: 'text-fig-text-red' },
      { key: 'near', label: t('dashboardPage.today.unpaid.near', { from: 61, to: limit.value - 1 }), value: toCount(sm.near ?? 0), bar: 'ulm-orange', cls: 'ulm-orange-text' }
    ]
  })
  // «1–20 / 7 280» ko'rinishidagi oraliq.
  const rangeText = computed(() => {
    const from = (page.value - 1) * PER_PAGE + 1
    const to = Math.min(page.value * PER_PAGE, total.value)
    return `${from}–${to} / ${toCount(total.value)}`
  })
  const onPage = (p) => {
    page.value = p
    load()
  }
</script>

<template>
  <UIModal
    v-model:visible="visible"
    :width="880"
    :title="$t('dashboardPage.today.unpaid.modalTitle', { year: data?.year ?? new Date().getFullYear() })"
  >
    <div class="flex flex-col gap-3">
      <!-- Umumiy ko'rsatkichlar: jami, limitdan oshganlar, limitga yaqinlar. -->
      <div class="grid grid-cols-3 gap-2">
        <div v-for="s in summary" :key="s.key" class="flex items-center gap-2 rounded-xl bg-fig-bg-secondary px-2 py-2 sm:gap-2.5 sm:px-3">
          <span class="h-8 w-1 shrink-0 self-stretch rounded-full" :class="s.bar"></span>
          <div class="flex min-w-0 flex-col">
            <span class="line-clamp-2 text-[11px] leading-4 text-fig-text-tertiary">{{ s.label }}</span>
            <n-skeleton v-if="!overall" height="20px" width="56px" round class="my-0.5" />
            <span v-else class="text-[18px] leading-6 font-bold tabular-nums" :class="s.cls">{{ s.value }}</span>
          </div>
        </div>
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
          <template #suffix>
            <n-spin v-if="loading && query" :size="12" />
          </template>
        </n-input>
        <span class="text-[12px] text-fig-text-tertiary sm:ml-auto">
          {{ $t('dashboardPage.today.unpaid.subtitle', { year: data?.year ?? new Date().getFullYear(), limit }) }}
        </span>
      </div>

      <!-- Ro'yxat oyna ichida skroll bo'ladi; qayta yuklashda eski ro'yxat xira turadi, ustida spinner. -->
      <div class="relative">
        <div ref="listRef" class="ulm-list flex flex-col gap-1 overflow-y-auto pr-1">
          <template v-if="firstLoad">
            <div v-for="i in 8" :key="i" class="flex items-center gap-2.5 rounded-lg bg-fig-bg-secondary px-2.5 py-2">
              <n-skeleton circle :width="28" :height="28" />
              <div class="flex flex-1 flex-col gap-1.5">
                <n-skeleton height="10px" :width="`${40 + ((i * 7) % 25)}%`" round />
                <n-skeleton height="4px" round />
              </div>
              <n-skeleton height="16px" width="48px" round />
            </div>
          </template>
          <div v-else-if="!items.length" class="flex flex-col items-center gap-1 py-12 text-center">
            <n-icon :component="Search16Regular" size="28" class="text-fig-text-tertiary opacity-60" />
            <span class="text-[13px] text-fig-text-secondary">{{ $t('content.no-data') }}</span>
            <span v-if="query" class="text-[12px] text-fig-text-tertiary">«{{ query }}»</span>
          </div>
          <UnpaidLeaveRow
            v-for="(r, i) in items"
            v-else
            :key="r.worker_id"
            :row="r"
            :limit="limit"
            :index="(page - 1) * PER_PAGE + i + 1"
            :dimmed="loading"
            :show-org="!isMobile"
          />
        </div>
        <div v-if="loading && !firstLoad && items.length" class="pointer-events-none absolute inset-0 flex items-center justify-center">
          <n-spin :size="24" />
        </div>
      </div>

      <!-- Pastki qator doim joyida — oyna balandligi kontentga qarab o'zgarmaydi. -->
      <div class="ulm-footer flex items-center gap-3 border-t border-fig-bg-tertiary pt-3">
        <span v-if="total" class="text-[12px] whitespace-nowrap text-fig-text-tertiary tabular-nums">{{ rangeText }}</span>
        <n-pagination
          v-if="total > PER_PAGE"
          class="ml-auto"
          :page="page"
          :page-size="PER_PAGE"
          :item-count="total"
          :page-slot="isMobile ? 5 : 7"
          :simple="isMobile"
          :disabled="loading"
          @update:page="onPage"
        />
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
    color: color-mix(in srgb, var(--fig-icon-orange) 75%, #000);
  }
  .ulm-list {
    height: min(56vh, 520px);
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
  .ulm-footer {
    min-height: 41px;
  }
</style>
