<script setup>
  // «Xodim» tabi filtri: korxona (bitta), bo'linma, holat va ta'til oyi.
  import { useComponentStore, useVacationScheduleStore } from '@stores'
  import { UIDepartmentSelect, UIPageFilter, UISelect } from '@components'
  import i18n from '@/i18n/index.js'
  import { MONTH_KEYS } from './vacationScheduleUtils.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const componentStore = useComponentStore()
  const work = computed(() => store.work)

  const states = computed(() => [
    { value: 'all', label: t('vacationSchedule.grid.stateAll') },
    { value: 'filled', label: t('vacationSchedule.grid.stateFilled') },
    { value: 'unfilled', label: t('vacationSchedule.grid.stateUnfilled') },
    { value: 'old', label: t('vacationSchedule.list.stateOld') }
  ])
  const months = computed(() => MONTH_KEYS.map((k, i) => ({ label: t(`month.${k}`), value: i + 1 })))

  onMounted(() => {
    if (!componentStore.structureList.length) componentStore._structures()
  })

  // Tanlangan korxonaning shu yildagi grafigi ochiladi.
  const orgCache = ref([])
  const orgModel = computed(() => {
    const org = store.activeOrg
    return org ? [{ id: org.id, name: org.name }] : []
  })
  const onOrg = async (v) => {
    const org = v?.[0]
    if (!org || org.id === store.activeOrgId) return
    if (await store.leaveWorker()) store.openOrgYear(org, store.activeYear)
    else orgCache.value = []
  }
  const onDepartment = async (v) => {
    if (await store.leaveWorker()) store.setWorkDepartment(v)
  }

  const filterCount = computed(
    () =>
      Number(work.value.params.state !== 'all') +
      Number(Boolean(work.value.params.month)) +
      Number(Boolean(work.value.department_id))
  )
  const onClear = async () => {
    if (work.value.department_id && !(await store.leaveWorker())) return
    work.value.params.state = 'all'
    work.value.params.month = null
    if (work.value.department_id) store.setWorkDepartment(null)
    else store.reloadWork()
  }
</script>

<template>
  <UIPageFilter
    :show-search-input="false"
    :show-add-button="false"
    :filter-count="filterCount"
    @onClear="onClear"
  >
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
            @updateModel="onOrg"
            @updateCheck="(v) => (orgCache = v)"
            @onSearch="componentStore._structures"
            @onSubmit="componentStore._structures"
          />
        </div>
        <template v-if="store.activeId">
          <div class="col-span-12">
            <label>{{ $t('content.department') }}</label>
            <UIDepartmentSelect
              :key="store.activeOrgId"
              :model-value="work.department_id"
              :organization="store.activeOrgId"
              own
              :placeholder="$t('vacationSchedule.grid.allDepartments')"
              @update:model-value="onDepartment"
            />
          </div>
          <div class="col-span-12">
            <label>{{ $t('content.status') }}</label>
            <n-select
              :value="work.params.state"
              :options="states"
              @update:value="store.setWorkState"
            />
          </div>
          <div class="col-span-12">
            <label>{{ $t('vacationSchedule.grid.vacationMonth') }}</label>
            <n-select
              v-model:value="work.params.month"
              clearable
              :disabled="work.params.state === 'unfilled'"
              :options="months"
              :placeholder="$t('vacationSchedule.grid.month')"
              @update:value="store.reloadWork()"
            />
          </div>
        </template>
      </div>
    </template>
  </UIPageFilter>
</template>
