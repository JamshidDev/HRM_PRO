<script setup>
  // «Arizalar muddati» — HR'ga yuborilgandan 15 kalendar kun ichida hal qilinishi nazorati.
  import { CheckmarkCircle16Regular, ChevronRight16Regular, Info16Regular, Timer20Regular } from '@vicons/fluent'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import { AppPaths } from '@/utils/AppPaths.js'
  import Utils from '@/utils/Utils.js'
  import { useRouter } from 'vue-router'
  import i18n from '@/i18n/index.js'
  import { formatCount } from './utils.js'

  const router = useRouter()
  const { t } = i18n.global
  const store = useDashboardStore()

  const loading = ref(false)
  const data = ref(null)
  let requestId = 0

  const load = () => {
    const id = ++requestId
    loading.value = true
    ApiService.dashboardService
      ._applicationReview({ params: store.appendParams({}) })
      .then((res) => {
        if (id === requestId) data.value = res.data?.data || null
      })
      .catch(() => {
        if (id === requestId) data.value = null
      })
      .finally(() => {
        if (id === requestId) loading.value = false
      })
  }

  watch(() => store.params.organizations, load, { immediate: true, deep: true })

  const days = computed(() => data.value?.days ?? 15)

  // Ochiq arizalar holati; review bo'lsa — bosilganda ro'yxat shu filtr bilan.
  const states = [
    { key: 'on_time', label: 'dashboardPage.review.onTime', bar: 'bg-fig-green', value: 'text-fig-chip-green-text', tile: 'bg-fig-chip-green' },
    { key: 'due_soon', review: 'due_soon', label: 'dashboardPage.review.dueSoon', bar: 'bg-fig-amber', value: 'text-fig-chip-amber-text', tile: 'bg-fig-chip-amber' },
    { key: 'overdue', review: 'overdue', label: 'dashboardPage.review.overdue', bar: 'bg-fig-red', value: 'text-fig-text-red', tile: 'bg-fig-red-50' }
  ]
  const stages = ['hr', 'agreement', 'director', 'worker']
  // Backend APPLICATION_REVIEW_SOON_DAYS bilan bir xil.
  const SOON_DAYS = 5
  const stateInfo = (key) =>
    t(`dashboardPage.review.info.${key}`, { n: days.value, soon: SOON_DAYS, from: days.value - SOON_DAYS })
  const clickable = (s) => !loading.value && !!s.review && countOf(s.key) > 0

  const countOf = (key) => Number(data.value?.states?.[key] ?? 0)
  const open = computed(() => Number(data.value?.open ?? 0))
  const share = (n, total) => (total ? Math.round((n / total) * 100) : 0)
  const stageCount = (stage, key) => Number(data.value?.stages?.[stage]?.[key] ?? 0)
  const stageTotal = (stage) => states.reduce((s, x) => s + stageCount(stage, x.key), 0)

  const resolved = computed(() => data.value?.resolved ?? null)
  const rate = computed(() => resolved.value?.on_time_rate ?? null)
  // Halqa: r=26 → aylana uzunligi ≈ 163.4.
  const RING = 2 * Math.PI * 26
  const rateColor = computed(() =>
    rate.value == null ? 'text-fig-text-tertiary' : rate.value >= 80 ? 'text-fig-green' : rate.value >= 50 ? 'text-fig-amber' : 'text-fig-red'
  )

  const onTile = (s) => clickable(s) && openList(s.review)
  const openList = (review) => {
    if (loading.value) return
    router.push({ path: Utils.routeHrmPathMaker(AppPaths.Application), query: review ? { review } : undefined })
  }
</script>

<template>
  <div class="flex flex-col gap-4 rounded-2xl bg-fig-block p-4 shadow-card">
    <!-- Sarlavha -->
    <button type="button" class="group flex min-h-9 items-center gap-2 text-left" @click="openList()">
      <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-fig-chip-pink text-fig-chip-pink-text">
        <n-icon size="18"><Timer20Regular /></n-icon>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-[14px] leading-[18px] font-semibold text-fig-text-primary">
          {{ $t('dashboardPage.review.title') }}
        </span>
        <span class="block truncate text-[12px] leading-4 text-fig-text-secondary">
          {{ $t('dashboardPage.review.subtitle', { n: days }) }}
        </span>
      </span>
      <n-skeleton v-if="loading" width="96px" height="24px" round />
      <span
        v-else
        class="shrink-0 rounded-full bg-fig-bg-secondary px-2.5 py-1 text-[12px] leading-4 font-medium text-fig-text-secondary"
      >
        <b class="tabular-nums text-fig-text-primary">{{ formatCount(open) }}</b> {{ $t('dashboardPage.review.openShort') }}
      </span>
      <n-icon size="16" class="shrink-0 text-fig-text-tertiary transition-transform group-hover:translate-x-0.5">
        <ChevronRight16Regular />
      </n-icon>
    </button>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.85fr)] xl:gap-0">
      <!-- Ochiq arizalar holati -->
      <section class="flex flex-col gap-3 xl:pr-4">
        <span class="text-[12px] leading-4 font-medium text-fig-text-secondary">{{ $t('dashboardPage.review.open') }}</span>
        <div class="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-fig-bg-secondary">
          <template v-if="!loading">
            <div
              v-for="s in states"
              v-show="countOf(s.key) > 0"
              :key="s.key"
              class="h-full transition-[width] duration-300"
              :class="s.bar"
              :style="{ width: share(countOf(s.key), open) + '%' }"
            />
          </template>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="s in states"
            :key="s.key"
            type="button"
            class="flex min-h-[76px] min-w-0 flex-col justify-between gap-1 rounded-xl px-2.5 py-2 text-left transition"
            :class="[countOf(s.key) === 0 && !loading ? 'bg-fig-bg-secondary' : s.tile, clickable(s) ? 'cursor-pointer hover:brightness-95' : 'cursor-default']"
            :aria-disabled="!clickable(s)"
            @click="onTile(s)"
          >
            <span class="flex items-center gap-1.5 text-[12px] leading-4 font-medium text-fig-text-secondary">
              <span class="size-2 shrink-0 rounded-full" :class="s.bar" />
              <span class="truncate">{{ $t(s.label) }}</span>
              <n-tooltip :style="{ maxWidth: '260px' }">
                <template #trigger>
                  <n-icon size="14" class="ml-auto shrink-0 cursor-help text-fig-text-tertiary" @click.stop>
                    <Info16Regular />
                  </n-icon>
                </template>
                {{ stateInfo(s.key) }}
              </n-tooltip>
            </span>
            <n-skeleton v-if="loading" width="40px" height="22px" round />
            <span v-else class="flex items-baseline justify-between gap-1">
              <span
                class="text-[20px] leading-6 font-semibold tabular-nums"
                :class="countOf(s.key) === 0 ? 'text-fig-text-tertiary' : s.value"
              >
                {{ formatCount(countOf(s.key)) }}
              </span>
              <span v-if="open && countOf(s.key)" class="text-[11px] leading-4 tabular-nums text-fig-text-tertiary">
                {{ share(countOf(s.key), open) }}%
              </span>
            </span>
          </button>
        </div>
      </section>

      <!-- Kimda turibdi -->
      <section class="flex flex-col gap-2.5 border-surface-line xl:border-l xl:px-4">
        <span class="text-[12px] leading-4 font-medium text-fig-text-secondary">{{ $t('dashboardPage.review.whereTitle') }}</span>
        <div v-for="st in stages" :key="st" class="flex flex-col gap-1">
          <div class="flex items-center justify-between gap-2 text-[12px] leading-4">
            <span class="truncate" :class="stageTotal(st) ? 'text-fig-text-primary' : 'text-fig-text-tertiary'">
              {{ $t(`dashboardPage.review.stages.${st}`) }}
            </span>
            <span class="flex shrink-0 items-center gap-1.5 tabular-nums">
              <span
                v-if="stageCount(st, 'overdue')"
                class="rounded-full bg-fig-red-50 px-1.5 text-[11px] leading-4 font-semibold text-fig-text-red"
              >
                {{ $t('dashboardPage.review.overdueShort', { n: formatCount(stageCount(st, 'overdue')) }) }}
              </span>
              <span class="font-semibold" :class="stageTotal(st) ? 'text-fig-text-primary' : 'text-fig-text-tertiary'">
                {{ formatCount(stageTotal(st)) }}
              </span>
            </span>
          </div>
          <div class="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-fig-bg-secondary">
            <div
              v-for="s in states"
              v-show="stageCount(st, s.key) > 0"
              :key="s.key"
              class="h-full transition-[width] duration-300"
              :class="s.bar"
              :style="{ width: share(stageCount(st, s.key), open) + '%' }"
            />
          </div>
        </div>
        <span class="mt-auto text-[11px] leading-4 text-fig-text-tertiary">{{ $t('dashboardPage.review.whereHint') }}</span>
      </section>

      <!-- Oxirgi 30 kun natijasi -->
      <section class="flex flex-col gap-3 border-surface-line xl:border-l xl:pl-4">
        <span class="flex items-center gap-1 text-[12px] leading-4 font-medium text-fig-text-secondary">
          <span class="truncate">{{ $t('dashboardPage.review.last30') }}</span>
          <n-tooltip :style="{ maxWidth: '280px' }">
            <template #trigger>
              <n-icon size="14" class="shrink-0 cursor-help text-fig-text-tertiary"><Info16Regular /></n-icon>
            </template>
            {{ $t('dashboardPage.review.last30Info', { n: days }) }}
          </n-tooltip>
        </span>
        <div class="flex items-center gap-3">
          <n-skeleton v-if="loading" circle width="64px" height="64px" />
          <div v-else class="relative size-16 shrink-0">
            <svg viewBox="0 0 64 64" class="size-16 -rotate-90">
              <circle cx="32" cy="32" r="26" fill="none" stroke-width="7" class="stroke-current text-fig-bg-secondary" />
              <circle
                v-if="rate != null"
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke-width="7"
                stroke-linecap="round"
                class="stroke-current transition-[stroke-dashoffset] duration-300"
                :class="rateColor"
                :stroke-dasharray="RING"
                :stroke-dashoffset="RING * (1 - rate / 100)"
              />
            </svg>
            <span class="absolute inset-0 flex items-center justify-center text-[14px] leading-[18px] font-semibold tabular-nums text-fig-text-primary">
              {{ rate == null ? '—' : rate + '%' }}
            </span>
          </div>
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="truncate text-[12px] leading-4 font-medium text-fig-text-primary">{{ $t('dashboardPage.review.onTimeRate') }}</span>
            <span class="truncate text-[12px] leading-4 text-fig-text-secondary">
              {{ $t('dashboardPage.review.avgDays') }}:
              <b class="tabular-nums text-fig-text-primary">
                {{ resolved?.avg_days == null ? '—' : $t('dashboardPage.review.daysValue', { n: resolved.avg_days }) }}
              </b>
            </span>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div class="flex flex-col gap-0.5 rounded-xl bg-fig-bg-secondary px-2.5 py-2">
            <span class="flex items-center gap-1 text-[12px] leading-4 text-fig-text-secondary">
              <n-icon size="14" class="shrink-0 text-fig-green"><CheckmarkCircle16Regular /></n-icon>
              <span class="truncate">{{ $t('dashboardPage.review.resolved') }}</span>
              <n-tooltip :style="{ maxWidth: '260px' }">
                <template #trigger>
                  <n-icon size="14" class="shrink-0 cursor-help text-fig-text-tertiary"><Info16Regular /></n-icon>
                </template>
                {{ $t('dashboardPage.review.resolvedInfo') }}
              </n-tooltip>
            </span>
            <n-skeleton v-if="loading" width="32px" height="20px" round />
            <b v-else class="text-[16px] leading-5 tabular-nums text-fig-text-primary">{{ formatCount(resolved?.total ?? 0) }}</b>
          </div>
          <div class="flex flex-col gap-0.5 rounded-xl px-2.5 py-2" :class="resolved?.late ? 'bg-fig-red-50' : 'bg-fig-bg-secondary'">
            <span class="flex items-center gap-1 text-[12px] leading-4 text-fig-text-secondary">
              <span class="truncate">{{ $t('dashboardPage.review.late') }}</span>
              <n-tooltip :style="{ maxWidth: '260px' }">
                <template #trigger>
                  <n-icon size="14" class="shrink-0 cursor-help text-fig-text-tertiary"><Info16Regular /></n-icon>
                </template>
                {{ $t('dashboardPage.review.lateInfo', { n: days }) }}
              </n-tooltip>
            </span>
            <n-skeleton v-if="loading" width="32px" height="20px" round />
            <b
              v-else
              class="text-[16px] leading-5 tabular-nums"
              :class="resolved?.late ? 'text-fig-text-red' : 'text-fig-text-tertiary'"
            >
              {{ formatCount(resolved?.late ?? 0) }}
            </b>
          </div>
        </div>
      </section>
    </div>

    <!-- Ochiq ariza yo'q -->
    <div
      v-if="!loading && data && open === 0"
      class="flex items-center gap-2 rounded-xl bg-fig-chip-green px-3 py-2 text-[12px] leading-4 font-medium text-fig-chip-green-text"
    >
      <n-icon size="16"><CheckmarkCircle16Regular /></n-icon>
      {{ $t('dashboardPage.review.noOpen') }}
    </div>
  </div>
</template>
