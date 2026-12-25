<script setup>
  // «Ta'tilga chiqqanlar» — oy kesimida, tasdiqlangan buyruqlar asosida.
  import { UIMonthSwitcher } from '@/components/index.js'
  import { CalendarCheckmark20Regular } from '@vicons/fluent'
  import VacationMonthFilters from './VacationMonthFilters.vue'
  import VacationMonthModal from './VacationMonthModal.vue'
  import VacationMonthTable from './VacationMonthTable.vue'
  import { formatCount } from './utils.js'
  import { useVacationMonth } from './vacationMonth.js'

  const PER_PAGE = 20
  const { store, loading, data, query, change, setMonth, setType } = useVacationMonth(PER_PAGE)
  watch(
    () => store.params.organizations.map((o) => o.id).join(','),
    () => change({ type: null }),
    { immediate: true }
  )

  // Qator oz bo'lsa karta pastida bo'sh joy qolmaydi (bo'sh holat — ixcham 180).
  const tableHeight = computed(() => {
    const n = data.value?.items?.length
    return n ? Math.min(560, Math.max(200, 52 + n * 46)) : data.value || !loading.value ? 180 : 560
  })

  const modal = ref(false)
  const total = computed(() => data.value?.pagination?.total ?? 0)
</script>

<template>
  <div class="flex flex-col gap-3 rounded-2xl bg-fig-block p-4 shadow-card">
    <div class="flex flex-wrap items-center gap-2">
      <span
        class="flex size-8 shrink-0 items-center justify-center rounded-full bg-fig-chip-green text-fig-chip-green-text"
      >
        <n-icon size="18"><CalendarCheckmark20Regular /></n-icon>
      </span>
      <p
        class="min-w-0 flex-1 truncate text-[14px] leading-[18px] font-semibold text-fig-text-primary"
      >
        {{ $t('dashboardPage.vacationMonth.title') }}
      </p>
      <UIMonthSwitcher :model-value="query.month" @update:model-value="setMonth" />
      <button
        type="button"
        class="shrink-0 cursor-pointer px-1 py-2 text-[12px] leading-4 whitespace-nowrap text-fig-text-brand transition-opacity hover:opacity-80"
        @click="modal = true"
      >
        {{ $t('content.detail') }} ↗
      </button>
    </div>

    <VacationMonthFilters :data="data" :type="query.type" @type="setType" />

    <div :style="{ height: `${tableHeight}px` }">
      <VacationMonthTable :data="data" :loading="loading" :per-page="PER_PAGE" />
    </div>

    <button
      v-if="total > PER_PAGE"
      type="button"
      class="cursor-pointer self-center text-[12px] leading-4 text-fig-text-brand hover:opacity-80"
      @click="modal = true"
    >
      {{ $t('dashboardPage.vacationMonth.showAll', { n: formatCount(total) }) }}
    </button>

    <VacationMonthModal v-model:visible="modal" :month="query.month" :type="query.type" />
  </div>
</template>
