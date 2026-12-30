<script setup>
  // «Ro'yxat» tabi: grafik bo'yicha xodimlar, oylar yuklamasi va filtrlar (faqat ko'rish).
  import { useComponentStore, useVacationScheduleStore } from '@stores'
  import { UIBadge, UIDepartmentSelect, UIPageFilter, UISelect, UITable, UIUser } from '@components'
  import {
    ArrowCircleDown32Regular,
    CalendarCheckmark20Regular,
    CalendarError20Regular,
    History20Regular,
    People20Regular
  } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { MONTH_KEYS } from './vacationScheduleUtils.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const componentStore = useComponentStore()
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
  // Tashkilot daraxti: tanlangan korxonaning shu yildagi grafigi ochiladi.
  const orgCache = ref([])
  const orgModel = computed(() => {
    const org = store.activeOrg
    return org ? [{ id: org.id, name: org.name }] : []
  })
  const onChangeOrg = (v) => {
    const org = v?.[0]
    if (!org || org.id === store.activeOrgId) return
    store.openOrgYear(org, store.activeYear)
  }
  onMounted(() => {
    if (!componentStore.structureList.length) componentStore._structures()
    // Birinchi yuklanish hali tugamagan yoki grafik yo'q; filtr natijasi bo'sh bo'lsa ham yangilanadi.
    if (grid.value.loading || (!store.activeId && !grid.value.rows.length)) return
    if (store.activeId) store._gridSummary()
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
  // Ko'rsatkich kartasi — shu holat bo'yicha filtr; qayta bosilsa hammasi.
  const onStatCard = (key) => {
    const state = key === 'total' || grid.value.params.state === key ? 'all' : key
    grid.value.params.state = state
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
      Number(Boolean(grid.value.params.month)) +
      Number(Boolean(grid.value.params.department_id))
  )
  const resetFilters = () => {
    grid.value.params.state = 'all'
    grid.value.params.month = null
    grid.value.params.department_id = null
    reload()
  }

  const tints = {
    blue: 'bg-fig-blue-100 text-fig-text-brand',
    green: 'bg-fig-green-100 text-fig-chip-green-text',
    amber: 'bg-fig-amber-100 text-fig-chip-amber-text',
    red: 'bg-fig-red-100 text-fig-text-red'
  }
  const stats = computed(() => [
    {
      key: 'total',
      label: t('vacationSchedule.list.workers'),
      value: summary.value?.total ?? (store.activeId ? null : grid.value.total),
      icon: People20Regular,
      tint: 'blue'
    },
    {
      key: 'filled',
      label: t('vacationSchedule.list.planned'),
      value: summary.value?.filled,
      icon: CalendarCheckmark20Regular,
      tint: 'green'
    },
    {
      key: 'unfilled',
      label: t('vacationSchedule.list.noMonth'),
      value: summary.value ? summary.value.total - summary.value.filled : null,
      icon: CalendarError20Regular,
      tint: 'amber'
    },
    {
      key: 'old',
      label: t('vacationSchedule.list.withOld'),
      value: summary.value?.with_old,
      icon: History20Regular,
      tint: 'red'
    }
  ])

  const columns = computed(() => [
    { key: 'worker', title: t('content.worker'), minWidth: 220 },
    { key: 'department', title: t('content.department'), minWidth: 220 },
    { key: 'work_year', title: t('vacationSchedule.list.workYear'), width: 110 },
    { key: 'period', title: t('vacationSchedule.grid.period'), width: 260 },
    { key: 'all_days', title: t('vacationSchedule.list.days'), width: 140 },
    { key: 'used', title: t('vacationSchedule.list.used'), width: 130 },
    { key: 'month', title: t('vacationSchedule.grid.month'), width: 130 }
  ])
  // «2027-03» → «Mart» (yil alohida ustunda).
  const monthName = (v) => t(`month.${MONTH_KEYS[Number(v.slice(5, 7)) - 1]}`)
  const dayLabel = (n) => `${n} ${t('vacationSchedule.grid.dayUnit')}`
  // Ro'yxatda shu yilga biriktirilgan davr (biriktirilmagan bo'lsa — joriy davr).
  const totalDays = (row) => row.all_days
</script>

<template>
  <!-- Jadval qolgan balandlikni to'liq egallaydi -->
  <div class="flex min-h-0 flex-1 flex-col gap-4">
    <UIPageFilter
      v-model:search="grid.params.search"
      :show-add-button="false"
      :auto-focus-input="false"
      :filter-count="filterCount"
      :search-loading="grid.loading"
      @onSearch="reload"
      @onClear="resetFilters"
    >
      <template #filterAction>
        <n-button
          v-if="store.activeId"
          v-fly-upload
          class="w-full! md:w-auto!"
          :loading="grid.exporting"
          @click="store._export()"
        >
          <template #icon><ArrowCircleDown32Regular /></template>
          {{ $t('content.download') }}
        </n-button>
      </template>
      <template #filterBefore><div class="vs-switch-gap" /></template>
      <template #filterContent>
        <div class="ui-filter-grid vs-filter-compact grid grid-cols-12">
          <div class="col-span-12">
            <label>{{ $t('content.organization') }}</label>
            <UISelect
              placement="bottom-end"
              :multiple="false"
              close-on-select
              :options="componentStore.structureList"
              :loading="componentStore.structureLoading || store.yearsLoading"
              :model-v="orgModel"
              :checked-val="orgCache"
              :placeholder="$t('content.organization')"
              v-model:search="componentStore.structureParams.search"
              @updateModel="onChangeOrg"
              @updateCheck="(v) => (orgCache = v)"
              @onSearch="componentStore._structures"
              @onSubmit="componentStore._structures"
            />
          </div>
          <div class="col-span-12">
            <label>{{ $t('content.department') }}</label>
            <UIDepartmentSelect
              :key="store.activeOrgId"
              v-model="grid.params.department_id"
              :organization="store.activeOrgId"
              own
              :placeholder="$t('vacationSchedule.grid.allDepartments')"
              @update:model-value="reload"
            />
          </div>
          <div class="col-span-6">
            <label>{{ $t('content.year') }}</label>
            <n-select
              :value="store.activeYear"
              :options="store.yearOptions"
              :loading="store.yearsLoading"
              :placeholder="$t('content.year')"
              @update:value="store.selectYearValue"
            />
          </div>
          <div class="col-span-6">
            <label>{{ $t('vacationSchedule.grid.vacationMonth') }}</label>
            <n-select
              v-model:value="grid.params.month"
              clearable
              :options="monthOptions"
              :placeholder="$t('vacationSchedule.grid.month')"
              @update:value="reload"
            />
          </div>
          <div class="col-span-12">
            <label>{{ $t('content.status') }}</label>
            <n-select
              v-model:value="grid.params.state"
              :options="stateOptions"
              @update:value="reload"
            />
          </div>
        </div>
      </template>
    </UIPageFilter>

    <!-- Ko'rsatkichlar va oylar taqsimoti — bitta ixcham blok; oy bosilsa shu oy bo'yicha filtr -->
    <div class="schedule-panel bg-surface-section p-1">
      <div class="flex flex-col rounded-2xl bg-fig-bg-secondary">
        <div class="grid grid-cols-2 gap-1.5 p-1.5 lg:grid-cols-4">
          <button
            v-for="s in stats"
            :key="s.key"
            type="button"
            :disabled="!store.activeId"
            :aria-pressed="grid.params.state === s.key"
            class="flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors"
            :class="
              grid.params.state === s.key
                ? 'border-fig-text-brand bg-fig-bg-brand-surface'
                : 'border-surface-line bg-surface-section enabled:hover:bg-fig-bg-tertiary'
            "
            @click="onStatCard(s.key)"
          >
            <span class="flex size-7 shrink-0 items-center justify-center rounded-lg leading-none" :class="tints[s.tint]">
              <n-icon :size="18"><component :is="s.icon" /></n-icon>
            </span>
            <div class="flex min-w-0 flex-col">
              <span class="truncate text-xs text-fig-text-secondary">{{ s.label }}</span>
              <span class="text-base leading-5 font-semibold text-fig-text-primary tabular-nums">
                {{ s.value ?? '—' }}
              </span>
            </div>
          </button>
        </div>
        <div class="h-px bg-fig-br-disable"></div>
        <div class="grid grid-cols-6 gap-1 p-1.5 lg:grid-cols-12">
          <button
            v-for="(k, i) in MONTH_KEYS"
            :key="k"
            type="button"
            class="flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-xs transition-colors"
            :class="[
              grid.params.month === i + 1
                ? 'border-fig-text-brand bg-fig-bg-brand-surface text-fig-text-brand'
                : 'border-surface-line bg-surface-section text-fig-text-secondary hover:bg-fig-bg-tertiary',
              !(summary?.months?.[i] > 0) && grid.params.month !== i + 1 ? 'opacity-50' : ''
            ]"
            @click="onMonthCard(i + 1)"
          >
            <span class="truncate">{{ $t(`month.${k}`) }}</span>
            <span class="font-semibold text-fig-text-primary tabular-nums">{{ summary?.months?.[i] ?? 0 }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="vs-list-table min-h-0 flex-1">
      <UITable
        :columns="columns"
        :data="grid.rows"
        :loading="grid.loading"
        :page="grid.params.page"
        :per-page="grid.params.per_page"
        :total="grid.total"
        storage-key="hrm-vacation-schedule-list"
        @change-page="onChangePage"
        @row-click="store.openFromList"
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
          <span class="line-clamp-2 text-sm leading-[18px] text-fig-text-primary">{{ row.department?.name }}</span>
        </template>
        <template #cell-period="{ row }">
          <div class="flex flex-col items-start gap-1">
            <span v-if="row.period_from" class="text-sm text-fig-text-primary tabular-nums">
              {{ Utils.timeOnlyDate(row.period_from) }} – {{ Utils.timeOnlyDate(row.period_to) }}
            </span>
          </div>
        </template>
        <!-- Ish yili — filtrdagi yil, davri kiritilmagan xodimda ham -->
        <template #cell-work_year>
          <UIBadge
            v-if="store.activeYear"
            class="vs-badge"
            :show-icon="false"
            :type="Utils.colorTypes.secondary"
            :label="String(store.activeYear)"
          />
        </template>
        <template #cell-used="{ row }">
          <span v-if="row.period_from" class="text-sm tabular-nums" :class="row.used ? 'text-fig-text-primary' : 'text-fig-text-tertiary'">
            {{ dayLabel(row.used ?? 0) }}
          </span>
        </template>
        <template #cell-all_days="{ row }">
          <!-- Jami kun, ostida qolgani -->
          <div v-if="row.period_from" class="flex flex-col tabular-nums">
            <span class="text-sm leading-[18px] text-fig-text-primary">{{ dayLabel(totalDays(row)) }}</span>
            <span class="text-[11px] leading-[14px] text-fig-text-secondary">
              {{ $t('vacationSchedule.list.left') }}: {{ dayLabel(row.left ?? totalDays(row)) }}
            </span>
          </div>
        </template>
        <template #cell-month="{ row }">
          <span v-if="row.plan_month" class="flex flex-col items-start gap-0.5">
            <UIBadge
              class="vs-badge"
              :show-icon="false"
              :type="Utils.colorTypes.secondary"
              :label="monthName(row.plan_month)"
            />
            <span v-if="row.moved" class="text-xs text-fig-chip-amber-text">{{ $t('vacationSchedule.changes.moved') }}</span>
          </span>
        </template>
      </UITable>
    </div>
  </div>
</template>

<style>
  /* Ixcham qatorlar: kichikroq chekka va avatar. */
  .vs-list-table .n-data-table-tbody .n-data-table-td {
    padding-top: 5px;
    padding-bottom: 5px;
  }
  .vs-list-table .n-data-table-tbody .n-avatar {
    --n-merged-size: 32px !important;
  }

  /* Ro'yxat filtri ixcham: oraliqlar va yorliqlar kichikroq (panel teleport bo'lgani uchun global). */
  .ui-filter-content .ui-filter-grid.vs-filter-compact {
    column-gap: 12px !important;
    row-gap: 12px !important;
  }
  .ui-filter-content .ui-filter-grid.vs-filter-compact label {
    margin-bottom: 2px !important;
    font-size: 12px !important;
  }
</style>
