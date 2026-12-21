<script setup>
  import { ArrowCircleDown32Regular, ArrowSync20Filled } from '@vicons/fluent'
  import {
    OnesCodeFilter,
    UIDepartmentSelect,
    UIPageFilter,
    UISelect,
    UIYearMonth
  } from '@/components/index.js'
  import { useAccountStore, useComponentStore, useTaxFourStore } from '@/store/modules/index.js'

  const store = useTaxFourStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  // Tanlangan korxona id'lari — ko'p 1C kod filtri uchun (bitta bo'lsa kodlar yuklanadi).
  const selectedOrgIds = computed(() => (store.params.organizations || []).map((o) => o?.id ?? o))

  const filterEvent = () => {
    if (!accStore.checkAction(accStore.pn.economistTaxFourRead)) return
    store.params.page = 1
    store._index()
  }

  const onChangeStructure = (v) => {
    store.params.organizations = v
    store.params.ones_code = null // korxona o'zgardi — kod filtrini bekor qilamiz
    store.params.departments = [] // korxona o'zgardi — bo'lim filtrini ham bekor qilamiz
    filterEvent()
  }

  const beforeShow = (v) => {
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  }

  const resetFilter = () => {
    store.params.organizations = []
    store.params.ones_code = null
    store.params.departments = []
    filterEvent()
  }

  const filterCount = computed(() => {
    return (
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.departments?.length))
    )
  })
  const onRefreshEv = () => {
    store.loading = true
    const params = {
      type: 'tax-four-applications',
      year: store.params.year,
      month: store.params.month
    }
    componentStore._refreshPin(params, store._index, () => {
      store.loading = false
    })
  }
</script>

<template>
  <UIPageFilter
    v-model:search="store.params.search"
    :search-loading="store.loading"
    :show-add-button="false"
    @onSearch="filterEvent"
    @show="beforeShow"
    @onClear="resetFilter"
    :filter-count="filterCount"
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
      <n-tooltip :delay="1500" placement="bottom" trigger="hover">
        <template #trigger>
          <n-button @click="onRefreshEv" :loading="store.loading" type="primary">
            {{ $t('content.refresh') }}
            <template #icon>
              <ArrowSync20Filled />
            </template>
          </n-button>
        </template>
        <span>{{ $t('monthReport.refreshDescription') }}</span>
      </n-tooltip>

      <n-button @click="store._download()" :loading="store.downloadLoading" type="success">
        <template #icon>
          <ArrowCircleDown32Regular />
        </template>
        {{ $t('content.template') }}
      </n-button>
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
        :organization="store.params.organizations"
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

<style scoped></style>
