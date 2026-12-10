<script setup>
  import { OnesCodeFilter, UIDepartmentSelect, UIPageFilter, UISelect, UIYearMonth } from '@/components/index.js'
  import {
    useAccountStore,
    useComponentStore,
    useSalaryReportStore
  } from '@/store/modules/index.js'
  import { ArrowCircleDown48Regular } from '@vicons/fluent'

  const store = useSalaryReportStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  const filterEvent = () => {
    if (!accStore.checkAction(accStore.pn.economistStatementsCode)) return
    if (store.activeTab === 1) {
      store._index()
    } else {
      store._indexOrg()
    }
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
      Number(Boolean(store.params.departments.length))
    )
  })

  const onClear = () => {
    store.params.organizations = []
    store.params.ones_code = null
    store.params.departments = []
    filterEvent()
  }

  onMounted(() => {
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  })
</script>

<template>
  <UIPageFilter
    @onClear="onClear"
    :filterCount="filterCount"
    v-model:search="store.params.search"
    @onSearch="filterEvent"
    :show-add-button="false"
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
      <n-button
        v-fly-upload
        :loading="store.downloadLoading"
        @click="store._downloadExcel()"
      >
        {{ $t('content.download') }}
        <template #icon>
          <ArrowCircleDown48Regular />
        </template>
      </n-button>
      <n-select
        class="w-full! md:w-[200px]!"
        v-model:value="store.activeTab"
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
        @defaultValue="(v) => (store.params.organizations = v)"
        @updateModel="onChangeStructure"
        :checkedVal="store.structureCheck2"
        @updateCheck="(v) => (store.structureCheck2 = v)"
        :loading="componentStore.structureLoading"
        v-model:search="componentStore.structureParams.search"
        @onSearch="componentStore._structures"
        @onSubmit="filterEvent"
      />
      <OnesCodeFilter
        :org-ids="selectedOrgIds"
        v-model="store.params.ones_code"
        @change="filterEvent"
      />
      <label class="mt-3 text-xs text-textColor3 mb-1 font-medium">{{
        $t('content.department')
      }}</label>
      <UIDepartmentSelect
        v-model="store.params.departments"
        :organization="selectedOrgIds"
        source="all"
        multiple
        @update:model-value="filterEvent"
      />
    </template>
  </UIPageFilter>
</template>
