<script setup>
  // «Arizalar muddati» — HR'ga yuborilgandan 15 kalendar kun ichida hal qilinishi nazorati.
  import { ChevronRight16Regular, Timer20Regular } from '@vicons/fluent'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import { AppPaths } from '@/utils/AppPaths.js'
  import Utils from '@/utils/Utils.js'
  import { useRouter } from 'vue-router'
  import { formatCount } from './utils.js'

  const router = useRouter()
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
    { key: 'on_time', label: 'dashboardPage.review.onTime', bar: 'bg-fig-green', value: 'text-fig-text-primary' },
    { key: 'due_soon', review: 'due_soon', label: 'dashboardPage.review.dueSoon', bar: 'bg-fig-amber', value: 'text-fig-chip-amber-text', tile: 'bg-fig-chip-amber' },
    { key: 'overdue', review: 'overdue', label: 'dashboardPage.review.overdue', bar: 'bg-fig-red', value: 'text-fig-text-red', tile: 'bg-fig-red-50' }
  ]
  const stages = ['hr', 'agreement', 'director', 'worker']

  const countOf = (key) => Number(data.value?.states?.[key] ?? 0)
  const open = computed(() => Number(data.value?.open ?? 0))
  const share = (n, total) => (total ? Math.round((n / total) * 100) : 0)
  const stageTotal = (stage) => states.reduce((s, x) => s + Number(data.value?.stages?.[stage]?.[x.key] ?? 0), 0)

  const resolved = computed(() => data.value?.resolved ?? null)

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
      <n-icon size="16" class="shrink-0 text-fig-text-tertiary transition-transform group-hover:translate-x-0.5">
        <ChevronRight16Regular />
      </n-icon>
    </button>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <!-- Ochiq arizalar holati -->
      <div class="flex flex-col gap-3">
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-[12px] leading-4 font-medium text-fig-text-secondary">{{ $t('dashboardPage.review.open') }}</span>
          <n-skeleton v-if="loading" width="40px" height="22px" round />
          <span v-else class="text-[20px] leading-6 font-semibold tabular-nums text-fig-text-primary">{{ formatCount(open) }}</span>
        </div>
        <div class="flex h-2 w-full overflow-hidden rounded-full bg-fig-bg-secondary">
          <div
            v-for="s in states"
            :key="s.key"
            :class="s.bar"
            :style="{ width: share(countOf(s.key), open) + '%' }"
          />
        </div>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="s in states"
            :key="s.key"
            type="button"
            :disabled="loading || !s.review || countOf(s.key) === 0"
            class="flex min-h-[68px] min-w-0 flex-col justify-between gap-1 rounded-xl px-2.5 py-2 text-left transition enabled:cursor-pointer enabled:hover:brightness-95 disabled:cursor-default"
            :class="s.tile || 'bg-fig-bg-secondary'"
            @click="openList(s.review)"
          >
            <span class="flex items-center gap-1.5 truncate text-[12px] leading-4 font-medium text-fig-text-secondary">
              <span class="size-2 shrink-0 rounded-full" :class="s.bar" />
              {{ $t(s.label) }}
            </span>
            <n-skeleton v-if="loading" width="40px" height="22px" round />
            <span
              v-else
              class="text-[20px] leading-6 font-semibold tabular-nums"
              :class="countOf(s.key) === 0 ? 'text-fig-text-tertiary' : s.value"
            >
              {{ formatCount(countOf(s.key)) }}
            </span>
          </button>
        </div>
      </div>

      <!-- Kimda turibdi -->
      <div class="flex flex-col gap-2">
        <span class="text-[12px] leading-4 font-medium text-fig-text-secondary">{{ $t('dashboardPage.review.whereTitle') }}</span>
        <div v-for="st in stages" :key="st" class="flex flex-col gap-1">
          <div class="flex items-center justify-between gap-2 text-[12px] leading-4">
            <span class="truncate text-fig-text-primary">{{ $t(`dashboardPage.review.stages.${st}`) }}</span>
            <span class="shrink-0 tabular-nums text-fig-text-secondary">
              <template v-if="data?.stages?.[st]?.overdue">
                <span class="font-semibold text-fig-text-red">{{ formatCount(data.stages[st].overdue) }}</span> /
              </template>
              {{ formatCount(stageTotal(st)) }}
            </span>
          </div>
          <div class="flex h-1.5 w-full overflow-hidden rounded-full bg-fig-bg-secondary">
            <div
              v-for="s in states"
              :key="s.key"
              :class="s.bar"
              :style="{ width: share(Number(data?.stages?.[st]?.[s.key] ?? 0), open) + '%' }"
            />
          </div>
        </div>
        <span class="text-[11px] leading-4 text-fig-text-tertiary">{{ $t('dashboardPage.review.whereHint') }}</span>
      </div>

      <!-- Oxirgi 30 kun natijasi -->
      <div class="flex flex-col gap-2">
        <span class="text-[12px] leading-4 font-medium text-fig-text-secondary">{{ $t('dashboardPage.review.last30') }}</span>
        <div class="grid grid-cols-2 gap-2">
          <div class="flex flex-col gap-1 rounded-xl bg-fig-bg-secondary px-2.5 py-2">
            <span class="truncate text-[12px] leading-4 text-fig-text-secondary">{{ $t('dashboardPage.review.onTimeRate') }}</span>
            <n-skeleton v-if="loading" width="40px" height="22px" round />
            <span v-else class="text-[20px] leading-6 font-semibold tabular-nums text-fig-text-primary">
              {{ resolved?.on_time_rate == null ? '—' : resolved.on_time_rate + '%' }}
            </span>
          </div>
          <div class="flex flex-col gap-1 rounded-xl bg-fig-bg-secondary px-2.5 py-2">
            <span class="truncate text-[12px] leading-4 text-fig-text-secondary">{{ $t('dashboardPage.review.avgDays') }}</span>
            <n-skeleton v-if="loading" width="40px" height="22px" round />
            <span v-else class="text-[20px] leading-6 font-semibold tabular-nums text-fig-text-primary">
              {{ resolved?.avg_days == null ? '—' : $t('dashboardPage.review.daysValue', { n: resolved.avg_days }) }}
            </span>
          </div>
        </div>
        <div class="flex items-center justify-between text-[12px] leading-4 text-fig-text-secondary">
          <span>{{ $t('dashboardPage.review.resolved') }}: <b class="tabular-nums text-fig-text-primary">{{ formatCount(resolved?.total ?? 0) }}</b></span>
          <span>{{ $t('dashboardPage.review.late') }}: <b class="tabular-nums text-fig-text-red">{{ formatCount(resolved?.late ?? 0) }}</b></span>
        </div>
      </div>
    </div>
  </div>
</template>
