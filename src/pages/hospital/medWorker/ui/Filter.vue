<script setup>
  import { UIDepartmentSelect, UIPageFilter, UISelect } from '@/components/index.js'
  import { useComponentStore, useMedWorkerStore } from '@/store/modules/index.js'

  const store = useMedWorkerStore()
  const componentStore = useComponentStore()

  const filterEvent = () => {
    store.params.page = 1
    store._index()
  }

  const onChange = (v) => {
    store.params.organizations = v
    store.params.departments = []
    filterEvent()
  }

  const onShow = () => {
    if (componentStore.allStructureList.length === 0) {
      componentStore._allStructures()
    }
    if (componentStore.contractTypeList.length === 0) {
      componentStore._enums()
    }
  }

  const onClear = () => {
    store.params.organizations = []
    store.params.departments = []
    store.params.contract_type = null
    filterEvent()
  }

  const filterCount = computed(
    () =>
      Number(store.params.organizations.length > 0) +
      Number(store.params.departments.length > 0) +
      Number(Boolean(store.params.contract_type))
  )
</script>

<template>
  <UIPageFilter
    v-model:search="store.params.search"
    :search-loading="store.loading"
    :show-add-button="false"
    :filterCount="filterCount"
    @onSearch="filterEvent"
    @show="onShow"
    @onClear="onClear"
  >
    <template #filterContent>
      <div class="w-full grid grid-cols-12">
        <div class="col-span-12">
          <label class="mt-3 text-xs text-gray-500 mb-1 font-medium">{{
            $t('actionLog.table.structure')
          }}</label>
          <UISelect
            :options="componentStore.allStructureList"
            :modelV="store.params.organizations"
            @defaultValue="(v) => (store.params.organizations = v)"
            @updateModel="onChange"
            :checkedVal="store.structureCheck2"
            @updateCheck="(v) => (store.structureCheck2 = v)"
            v-model:search="componentStore.allStructureParams.search"
            @onSearch="componentStore._allStructures"
            :loading="componentStore.allStructureLoading"
            @onSubmit="filterEvent"
          />
        </div>
        <div class="col-span-12 mt-3">
          <label class="text-xs text-gray-500 mb-1 font-medium">{{
            $t('medWorker.form.department')
          }}</label>
          <UIDepartmentSelect
            v-model="store.params.departments"
            :organization="store.params.organizations"
            source="all"
            multiple
            @update:model-value="filterEvent"
          />
        </div>
        <div class="col-span-12 mt-3">
          <label class="text-xs text-gray-500 mb-1 font-medium">{{
            $t('workerPage.filter.contract_type')
          }}</label>
          <n-select
            v-model:value="store.params.contract_type"
            :options="componentStore.contractTypeList"
            label-field="name"
            value-field="id"
            filterable
            clearable
            :loading="componentStore.enumLoading"
            :virtual-scroll="false"
            :menu-props="{ class: 'med-contract-type-menu' }"
            @update:value="filterEvent"
          />
        </div>
      </div>
    </template>
  </UIPageFilter>
</template>

<style>
  /* Menyu teleport qilinadi — scoped yetib bormaydi. Uzun yorliq keyingi qatorga tushadi. */
  .med-contract-type-menu .n-base-select-option {
    height: auto;
    padding-top: 6px;
    padding-bottom: 6px;
  }
  .med-contract-type-menu .n-base-select-option .n-base-select-option__content {
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 1.3;
  }
</style>
