<script setup>
  // «Xodim» tabi: chapda xodimlar, o'ngda tanlangan xodim formasi.
  import { useVacationScheduleStore } from '@stores'
  import { useDebounceFn } from '@vueuse/core'
  import { UIBadge, UIUser } from '@components'
  import { People20Regular } from '@vicons/fluent'
  import searchIcon from '@/assets/icons/search.svg?url'
  import SchedulePanel from './SchedulePanel.vue'
  import Utils from '@/utils/Utils.js'
  import { MONTH_KEYS } from './vacationScheduleUtils.js'
  import WorkFilter from './WorkFilter.vue'
  import WorkerPanel from './WorkerPanel.vue'

  const store = useVacationScheduleStore()
  const work = computed(() => store.work)
  const summary = computed(() => work.value.summary)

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

  const unfilledCount = computed(() => (summary.value ? summary.value.total - summary.value.filled : 0))
  const reload = () => store.reloadWork()
  // Yozish to'xtagach o'zi qidiradi, Enter shart emas.
  const onSearchInput = useDebounceFn(reload, 400)
  const onYear = async (v) => {
    if (await store.leaveWorker()) store.selectYearValue(v)
  }
  const onPage = (p) => {
    work.value.params.page = p
    work.value.lastIdx = 0
    store._workWorkers()
  }
  const person = (row) => ({
    photo: row.worker?.photo,
    firstName: row.worker?.first_name ?? '',
    middleName: row.worker?.middle_name ?? '',
    lastName: row.worker?.last_name ?? '',
    position: row.position
  })
</script>

<template>
  <div class="flex flex-col gap-4">
    <WorkFilter />

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
      <!-- Xodimlar paneli ekran balandligida, ro'yxat ichida aylanadi -->
      <SchedulePanel
        class="xl:sticky xl:top-0 xl:h-[calc(100dvh-80px)] xl:self-start"
        :title="$t('vacationSchedule.work.workers')"
        :icon="People20Regular"
        inner-class="min-h-0 flex-1 gap-3 p-2"
      >
        <template #header-extra>
          <span v-if="summary" class="text-xs font-medium text-fig-text-secondary tabular-nums">
            {{ summary.filled }} / {{ summary.total }}
          </span>
        </template>
        <!-- Qidiruv va yil bir qatorda, bo'lim va korxona — filtrda -->
        <div class="flex items-center gap-2">
          <n-input
            v-model:value="work.params.search"
            class="ui-page-search min-w-0 flex-1"
            clearable
            :placeholder="$t('vacationSchedule.work.searchPh')"
            @keyup.enter="reload"
            @input="onSearchInput"
          >
            <template #prefix><img class="ui-page-search-icon" :src="searchIcon" alt="" /></template>
          </n-input>
          <n-select
            class="w-[84px]! shrink-0"
            :value="store.activeYear"
            :options="store.yearOptions"
            :loading="store.yearsLoading"
            :placeholder="$t('content.year')"
            @update:value="onYear"
          />
        </div>

        <n-checkbox
          class="px-1"
          :checked="work.params.state === 'unfilled'"
          @update:checked="(v) => store.setWorkState(v ? 'unfilled' : 'all')"
        >
          <span class="text-xs">{{ $t('vacationSchedule.work.onlyUnfilled', { n: unfilledCount }) }}</span>
        </n-checkbox>

        <n-spin :show="work.loading" class="nk-scroll -mr-1 min-h-0 flex-1 overflow-x-hidden overflow-y-auto pr-1">
          <div class="flex min-h-[200px] flex-col gap-1">
            <button
              v-for="row in work.workers"
              :key="row.id"
              type="button"
              :disabled="row.id < 0"
              class="flex items-center gap-2 rounded-xl px-2 py-2 text-left transition-colors"
              :class="
                work.workerId === row.worker.id
                  ? 'bg-fig-bg-brand-surface shadow-[inset_0_0_0_1px_var(--fig-text-brand)]'
                  : 'bg-fig-block hover:bg-fig-bg-tertiary'
              "
              @click="store.pickWorker(row.worker.id)"
            >
              <div class="min-w-0 flex-1"><UIUser :data="person(row)" hide-tooltip /></div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <UIBadge
                  class="vs-badge"
                  v-if="row.month"
                  :show-icon="false"
                  :type="Utils.colorTypes.secondary"
                  :label="$t(`month.${MONTH_KEYS[row.month - 1]}`)"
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
        <div class="flex items-center justify-center">
          <n-pagination
            :page="work.params.page"
            :page-size="work.params.per_page"
            :item-count="work.total"
            :page-slot="5"
            @update:page="onPage"
          />
        </div>
      </SchedulePanel>

      <WorkerPanel />
    </div>
  </div>
</template>
