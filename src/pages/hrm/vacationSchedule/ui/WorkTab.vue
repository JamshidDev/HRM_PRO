<script setup>
  // «Ishlash» tabi: chapda bo'lim → xodimlar, o'ngda tanlangan xodim formasi.
  import { useVacationScheduleStore } from '@stores'
  import { UIBadge, UIDepartmentSelect, UIPageFilter, UISegmentTabs, UIUser } from '@components'
  import { People20Regular } from '@vicons/fluent'
  import searchIcon from '@/assets/icons/search.svg?url'
  import Utils from '@/utils/Utils.js'
  import SchedulePanel from './SchedulePanel.vue'
  import ScheduleSwitch from './ScheduleSwitch.vue'
  import i18n from '@/i18n/index.js'
  import { MONTH_KEYS } from './vacationScheduleUtils.js'
  import WorkerPanel from './WorkerPanel.vue'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const work = computed(() => store.work)
  const summary = computed(() => work.value.summary)
  const orgId = computed(() => store.grid.summary?.organization_id ?? null)

  onMounted(() => {
    if (!work.value.summary) store._workSummary()
    if (!work.value.workers.length) store._workWorkers()
  })
  watch(
    () => store.activeId,
    () => {
      store._workSummary()
      store._workWorkers()
    }
  )

  const progress = computed(() =>
    summary.value?.total ? Math.round((summary.value.filled / summary.value.total) * 100) : 0
  )
  const states = computed(() => [
    { id: 'all', name: t('vacationSchedule.grid.stateAll') },
    { id: 'unfilled', name: t('vacationSchedule.work.empty') }
  ])
  const reload = () => {
    work.value.params.page = 1
    store._workWorkers()
  }
  const onState = (v) => {
    work.value.params.state = v
    reload()
  }
  const onPage = (p) => {
    work.value.params.page = p
    store._workWorkers()
  }
  const person = (row) => ({
    photo: row.worker?.photo,
    firstName: row.worker?.first_name ?? '',
    middleName: row.worker?.middle_name ?? '',
    lastName: row.worker?.last_name ?? '',
    position: row.position
  })
  const hasOld = (row) => (row.extra || []).some((x) => x.kind === 2)
</script>

<template>
  <div class="flex flex-col gap-4">
    <UIPageFilter :show-search-input="false" :show-add-button="false" :show-filter-button="false">
      <template #filterBefore><ScheduleSwitch /></template>
      <template #filterAction>
        <!-- Saqlash va xodimlar orasida yurish tugmalari WorkerPanel'dan shu yerga teleport qilinadi -->
        <div id="schedule-work-actions" class="flex items-center gap-2"></div>
      </template>
    </UIPageFilter>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
      <SchedulePanel
        class="self-start"
        :title="$t('vacationSchedule.work.workers')"
        :icon="People20Regular"
        inner-class="gap-3 p-2"
      >
        <template #header-extra>
          <span v-if="summary" class="text-xs font-medium text-fig-text-secondary tabular-nums">
            {{ summary.filled }} / {{ summary.total }}
          </span>
        </template>
        <n-progress
          v-if="summary"
          type="line"
          :percentage="progress"
          :show-indicator="false"
          :height="4"
        />
        <UIDepartmentSelect
          :model-value="work.department_id"
          :organization="orgId"
          own
          :placeholder="$t('vacationSchedule.grid.allDepartments')"
          @update:model-value="(v) => store.setWorkDepartment(v)"
        />
        <n-input
          v-model:value="work.params.search"
          class="ui-page-search"
          clearable
          :placeholder="$t('vacationSchedule.work.searchPh')"
          @keyup.enter="reload"
          @clear="reload"
        >
          <template #prefix><img class="ui-page-search-icon" :src="searchIcon" alt="" /></template>
        </n-input>
        <UISegmentTabs
          :model-value="work.params.state"
          :tabs="states"
          size="sm"
          @update:model-value="onState"
        />

        <n-spin :show="work.loading">
          <div class="flex min-h-[200px] flex-col gap-1">
            <button
              v-for="row in work.workers"
              :key="row.id"
              type="button"
              class="flex items-center gap-2 rounded-xl px-2 py-2 text-left transition-colors"
              :class="
                work.workerId === row.worker.id
                  ? 'bg-fig-bg-brand-surface shadow-[inset_0_0_0_1px_var(--fig-text-brand)]'
                  : 'bg-fig-block hover:bg-fig-bg-tertiary'
              "
              @click="store.openWorker(row.worker.id)"
            >
              <div class="min-w-0 flex-1"><UIUser :data="person(row)" /></div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <UIBadge
                  v-if="row.month"
                  :show-icon="false"
                  :label="$t(`month.${MONTH_KEYS[row.month - 1]}`)"
                />
                <UIBadge
                  v-else
                  :show-icon="false"
                  :type="Utils.colorTypes.secondary"
                  :label="$t('vacationSchedule.work.empty')"
                />
                <UIBadge
                  v-if="hasOld(row)"
                  :show-icon="false"
                  :type="Utils.colorTypes.warning"
                  :label="$t('vacationSchedule.work.oldRest')"
                />
              </div>
            </button>
            <span
              v-if="!work.loading && !work.workers.length"
              class="py-6 text-center text-xs text-fig-text-secondary"
            >
              {{ $t('content.no-data') }}
            </span>
          </div>
        </n-spin>
        <div class="flex items-center justify-between gap-2 text-xs text-fig-text-secondary">
          <span class="tabular-nums">{{ work.total }}</span>
          <n-pagination
            :page="work.params.page"
            :page-size="work.params.per_page"
            :item-count="work.total"
            :page-slot="5"
            size="small"
            @update:page="onPage"
          />
        </div>
      </SchedulePanel>

      <WorkerPanel />
    </div>
  </div>
</template>
