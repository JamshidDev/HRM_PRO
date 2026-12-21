<script setup>
  import { UIDepartmentSelect, UIPageFilter, UISelect, UIYearMonth } from '@/components/index.js'
  import {
    useAccountStore,
    useComponentStore,
    useSalaryCategoryStore
  } from '@/store/modules/index.js'

  const accStore = useAccountStore()
  const store = useSalaryCategoryStore()
  const componentStore = useComponentStore()

  const onAdd = () => {
    if (!accStore.checkAction(accStore.pn.economistWorkerCategoriesWrite)) return
    store.resetForm()
    store.visibleType = true
    store.visible = true
  }

  const filterEvent = () => {
    if (!accStore.checkAction(accStore.pn.economistWorkerCategoriesRead)) return
    store.params.page = 1
    if (store.activeTab === 1) {
      store._index()
    } else {
      store._byOrganization()
    }
  }

  const onChangeStructure = (v) => {
    store.params.organizations = v
    store.params.departments = [] // korxona o'zgardi — bo'lim filtrini bekor qilamiz
    filterEvent()
  }

  // Tab (oy / korxona bo'yicha) o'zgarganda tegishli ro'yxatni qayta yuklaymiz —
  // ilgari tab almashganda hech narsa yuklanmasdi (filter «ishlamayotgandek»).
  const onTabChange = (v) => {
    store.activeTab = v
    filterEvent()
  }

  const filterCount = computed(() => {
    return (
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.departments?.length))
    )
  })

  const beforeShow = (v) => {
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  }

  const onClear = () => {
    store.params.organizations = []
    store.params.departments = []
    filterEvent()
  }
</script>

<template>
  <UIPageFilter
    @onClear="onClear"
    @show="beforeShow"
    :filterCount="filterCount"
    v-model:search="store.params.search"
    @onSearch="filterEvent"
    @onAdd="onAdd"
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
      <n-select
        class="w-full! md:w-[200px]!"
        :value="store.activeTab"
        @update:value="onTabChange"
        :options="store.tabs"
        label-field="name"
        value-field="id"
      />
    </template>
    <template #filterContent>
      <label class="mt-3 text-xs text-textColor3 mb-1 font-medium">{{
        $t('actionLog.table.structure')
      }}</label>
      <UISelect
        :options="componentStore.structureList"
        :modelV="store.params.organizations"
        @updateModel="onChangeStructure"
        @defaultValue="(v) => (store.params.organizations = v)"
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
        :organization="store.params.organizations"
        source="all"
        multiple
        @update:model-value="filterEvent"
      />
    </template>
  </UIPageFilter>
</template>
