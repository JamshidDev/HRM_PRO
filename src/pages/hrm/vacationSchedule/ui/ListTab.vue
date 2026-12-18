<script setup>
  // «Ro'yxat» tabi: grafik bo'yicha xodimlar, oylar yuklamasi va filtrlar (faqat ko'rish).
  import { useVacationScheduleStore } from '@stores'
  import { UIBadge, UIDepartmentSelect, UIPageFilter, UITable, UIUser } from '@components'
  import {
    ArrowCircleDown32Regular,
    CalendarLtr20Regular,
    CalendarCheckmark20Regular,
    CalendarError20Regular,
    History20Regular,
    People20Regular
  } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import SchedulePanel from './SchedulePanel.vue'
  import ScheduleSwitch from './ScheduleSwitch.vue'
  import i18n from '@/i18n/index.js'
  import { MONTH_KEYS } from './vacationScheduleUtils.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const grid = computed(() => store.grid)
  const summary = computed(() => grid.value.summary)

  const monthOptions = MONTH_KEYS.map((k, i) => ({ label: t(`month.${k}`), value: i + 1 }))
  const stateOptions = computed(() => [
    { label: t('vacationSchedule.grid.stateAll'), value: 'all' },
    { label: t('vacationSchedule.grid.stateFilled'), value: 'filled' },
    { label: t('vacationSchedule.grid.stateUnfilled'), value: 'unfilled' },
    { label: t('vacationSchedule.list.stateOld'), value: 'old' }
  ])

  // Ishlash tabidan qaytilganda o'zgarishlar ko'rinsin.
  onMounted(() => {
    if (!grid.value.rows.length) return
    store._gridSummary()
    store._gridRows()
  })
  const reload = () => {
    grid.value.params.page = 1
    store._gridRows()
  }
  const onMonthCard = (m) => {
    grid.value.params.month = grid.value.params.month === m ? null : m
    reload()
  }
  const onChangePage = ({ page, per_page }) => {
    grid.value.params.page = page
    grid.value.params.per_page = per_page
    store._gridRows()
  }
  const filterCount = computed(
    () =>
      Number(grid.value.params.state && grid.value.params.state !== 'all') +
      Number(Boolean(grid.value.params.month))
  )
  const resetFilters = () => {
    grid.value.params.state = 'all'
    grid.value.params.month = null
    reload()
  }

  const stats = computed(() => [
    {
      key: 'total',
      label: t('vacationSchedule.list.workers'),
      value: summary.value?.total,
      icon: People20Regular,
      tint: 'bg-fig-blue-100 text-fig-text-brand'
    },
    {
      key: 'filled',
      label: t('vacationSchedule.list.planned'),
      value: summary.value?.filled,
      icon: CalendarCheckmark20Regular,
      tint: 'bg-fig-green-100 text-fig-chip-green-text'
    },
    {
      key: 'unfilled',
      label: t('vacationSchedule.list.noMonth'),
      value: summary.value ? summary.value.total - summary.value.filled : null,
      icon: CalendarError20Regular,
      tint: 'bg-fig-amber-100 text-fig-chip-amber-text'
    },
    {
      key: 'old',
      label: t('vacationSchedule.list.withOld'),
      value: summary.value?.with_old,
      icon: History20Regular,
      tint: 'bg-fig-red-100 text-fig-text-red'
    }
  ])
  // Eng ko'p yuklangan oylar ajratib ko'rsatiladi (o'rtachadan 30% ortiq).
  const busy = computed(() => {
    const m = summary.value?.months || []
    const avg = m.reduce((s, v) => s + v, 0) / 12
    return m.map((v) => avg > 0 && v > avg * 1.3)
  })

  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 220 },
    { key: 'department', title: t('content.department'), minWidth: 220 },
    { key: 'period', title: t('vacationSchedule.grid.period'), width: 260 },
    { key: 'all_days', title: t('vacationSchedule.list.days'), width: 110 },
    { key: 'month', title: t('vacationSchedule.grid.month'), width: 130 }
  ])
  // «2025-03-01» → «2025–26».
  const workYear = (d) => `${d.slice(0, 4)}–${String(Number(d.slice(0, 4)) + 1).slice(2)}`
  const oldDays = (row) => (row.extra || []).filter((x) => x.kind === 2)
  const dayLabel = (n) => `${n} ${t('vacationSchedule.grid.dayUnit')}`
  const totalDays = (row) => row.all_days + (row.extra || []).reduce((s, x) => s + x.days, 0)
</script>

<template>
  <div class="flex flex-col gap-4">
    <UIPageFilter
      v-model:search="grid.params.search"
      :show-add-button="false"
      :auto-focus-input="false"
      :filter-count="filterCount"
      :search-loading="grid.loading"
      @onSearch="reload"
      @onClear="resetFilters"
    >
      <template #filterSearch><ScheduleSwitch /></template>
      <template #filterAction>
        <div class="w-full md:w-[260px]">
          <UIDepartmentSelect
            v-model="grid.params.department_id"
            :organization="summary?.organization_id"
            own
            :placeholder="$t('vacationSchedule.grid.allDepartments')"
            @update:model-value="reload"
          />
        </div>
        <n-button
          v-fly-upload
          class="schedule-download-button w-full! md:w-auto!"
          :loading="grid.exporting"
          @click="store._export()"
        >
          <template #icon><ArrowCircleDown32Regular /></template>
          {{ $t('content.download') }}
        </n-button>
      </template>
      <template #filterContent>
        <div class="ui-filter-grid grid grid-cols-12 gap-x-5 gap-y-4">
          <div class="col-span-12">
            <label>{{ $t('content.status') }}</label>
            <n-select
              v-model:value="grid.params.state"
              :options="stateOptions"
              @update:value="reload"
            />
          </div>
          <div class="col-span-12">
            <label>{{ $t('vacationSchedule.grid.vacationMonth') }}</label>
            <n-select
              v-model:value="grid.params.month"
              clearable
              :options="monthOptions"
              :placeholder="$t('vacationSchedule.grid.month')"
              @update:value="reload"
            />
          </div>
        </div>
      </template>
    </UIPageFilter>

    <!-- Ko'rsatkichlar: dashboard KPI kartalari uslubida -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div
        v-for="s in stats"
        :key="s.key"
        class="flex flex-col gap-2 rounded-2xl bg-fig-block px-1 pt-1.5 pb-1 shadow-card"
      >
        <div class="flex items-center gap-1 px-2">
          <span class="shrink-0 rounded-lg p-1" :class="s.tint">
            <n-icon :size="20" class="flex"><component :is="s.icon" /></n-icon>
          </span>
          <p class="min-w-0 flex-1 truncate text-sm leading-[18px] font-medium text-fig-text-tertiary">
            {{ s.label }}
          </p>
        </div>
        <div class="rounded-xl bg-fig-bg-secondary px-3 py-2">
          <span class="text-xl leading-7 font-semibold text-fig-text-primary tabular-nums">
            {{ s.value ?? '—' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Oylar bo'yicha taqsimot: bosilsa shu oy bo'yicha filtr -->
    <SchedulePanel :title="$t('vacationSchedule.list.byMonth')" :icon="CalendarLtr20Regular" inner-class="p-1">
      <div class="grid grid-cols-6 gap-1 lg:grid-cols-12">
        <button
          v-for="(k, i) in MONTH_KEYS"
          :key="k"
          type="button"
          class="rounded-lg px-1 py-1.5 text-center transition-colors"
          :class="[
            grid.params.month === i + 1
              ? 'bg-fig-bg-brand-surface text-fig-text-brand'
              : busy[i]
                ? 'bg-fig-chip-amber text-fig-chip-amber-text'
                : 'bg-fig-block text-fig-text-primary hover:bg-fig-bg-tertiary'
          ]"
          @click="onMonthCard(i + 1)"
        >
          <div class="text-[11px] leading-4 opacity-80">{{ $t(`month.${k}`).slice(0, 3) }}</div>
          <div class="text-sm leading-5 font-semibold tabular-nums">{{ summary?.months?.[i] ?? 0 }}</div>
        </button>
      </div>
    </SchedulePanel>

    <UITable
      :columns="columns"
      :data="grid.rows"
      :loading="grid.loading"
      :page="grid.params.page"
      :per-page="grid.params.per_page"
      :total="grid.total"
      storage-key="hrm-vacation-schedule-list"
      @change-page="onChangePage"
    >
      <template #cell-worker="{ row }">
        <UIUser
          :short="false"
          :data="{
            photo: row.worker?.photo,
            firstName: row.worker?.first_name ?? '',
            middleName: row.worker?.middle_name ?? '',
            lastName: row.worker?.last_name ?? '',
            position: row.position
          }"
        />
      </template>
      <template #cell-department="{ row }">
        <span class="line-clamp-2 text-xs text-fig-text-secondary">{{ row.department?.name }}</span>
      </template>
      <template #cell-period="{ row }">
        <div class="flex flex-col items-start gap-1">
          <div class="flex gap-1.5">
            <UIBadge :show-icon="false" :label="Utils.timeOnlyDate(row.period_from)" />
            <UIBadge :show-icon="false" :label="Utils.timeOnlyDate(row.period_to)" />
          </div>
          <UIBadge
            v-for="o in oldDays(row)"
            :key="o.period_from"
            :show-icon="false"
            :type="Utils.colorTypes.warning"
            :label="'+ ' + $t('vacationSchedule.list.oldFrom', { period: workYear(o.period_from), n: o.days })"
          />
        </div>
      </template>
      <template #cell-all_days="{ row }">
        <UIBadge :show-icon="false" :type="Utils.colorTypes.success" :label="dayLabel(totalDays(row))" />
      </template>
      <template #cell-month="{ row }">
        <UIBadge
          v-if="row.month"
          :show-icon="false"
          :label="$t(`month.${MONTH_KEYS[row.month - 1]}`)"
        />
        <UIBadge v-else :show-icon="false" :type="Utils.colorTypes.secondary" :label="$t('vacationSchedule.work.empty')" />
      </template>
    </UITable>
  </div>
</template>

<style scoped>
  .schedule-download-button {
    --n-height: 32px !important;
  }
</style>
