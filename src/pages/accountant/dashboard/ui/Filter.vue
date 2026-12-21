<script setup>
  import {
    OnesCodeFilter,
    UIDepartmentSelect,
    UIPageFilter,
    UISelect,
    UIYearMonth
  } from '@/components/index.js'
  import {
    useAccDashboardStore,
    useAccountStore,
    useComponentStore
  } from '@/store/modules/index.js'

  const store = useAccDashboardStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  const filterEvent = () => {
    if (!accStore.checkAction(accStore.pn.economistDashboard)) return
    store.params.page = 1
    store._index()
  }

  const onChangeStructure = (v) => {
    store.params.organizations = v
    store.params.ones_code = null // korxona o'zgardi — kod filtrini bekor qilamiz
    store.params.departments = [] // korxona o'zgardi — bo'lim filtrini ham bekor qilamiz
    filterEvent()
  }

  const selectedOrgIds = computed(() => (store.params.organizations || []).map((o) => o?.id ?? o))

  const filterCount = computed(() => {
    return (
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.departments?.length))
    )
  })

  const resetFilter = () => {
    store.params.organizations = []
    store.params.ones_code = null
    store.params.departments = []
    filterEvent()
  }

  const beforeShow = (v) => {
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  }
</script>

<template>
  <UIPageFilter
    @show="beforeShow"
    v-model:search="store.params.search"
    :search-loading="store.loading"
    @onSearch="filterEvent"
    :show-add-button="false"
    :filterCount="filterCount"
    @onClear="resetFilter"
  >
    <template #filterAction>
      <div class="max-w-[160px]">
        <UIYearMonth
          v-model:year="store.params.year"
          v-model:month="store.params.month"
          :clearable="false"
          @change="filterEvent"
        />
      </div>
    </template>
    <template #filterContent>
      <label class="mt-3 text-xs text-textColor3 mb-1 font-medium">{{
        $t('actionLog.table.structure')
      }}</label>
      <UISelect
        :options="componentStore.structureList"
        :modelV="store.params.organizations"
        @defaultValue="(v) => (store.params.organizations = v)"
        @updateModel="onChangeStructure"
        :checkedVal="store.structureCheck2"
        @updateCheck="(v) => (store.structureCheck2 = v)"
        :loading="componentStore.structureLoading"
        v-model:search="componentStore.structureParams.search"
        @onSearch="componentStore._structures"
        @onSubmit="filterEvent"
      />

      <label class="mt-3 text-xs text-textColor3 mb-1 font-medium block">{{
        $t('content.department')
      }}</label>
      <UIDepartmentSelect
        v-model="store.params.departments"
        :organization="selectedOrgIds"
        source="all"
        multiple
        @update:model-value="filterEvent"
      />
      <OnesCodeFilter
        :org-ids="selectedOrgIds"
        v-model="store.params.ones_code"
        @change="filterEvent"
      />
    </template>
  </UIPageFilter>
</template>
