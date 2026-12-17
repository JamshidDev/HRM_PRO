<script setup>
  import {
    OnesCodeFilter,
    UIDepartmentSelect,
    UIPageFilter,
    UISelect,
    UIYearMonth
  } from '@/components/index.js'
  import {
    useAccountStore,
    useComponentStore,
    useSalaryControlStore
  } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'

  const store = useSalaryControlStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  const filterEvent = () => {
    if (!accStore.checkAction(accStore.pn.economistSalaryControlRead)) return
    store._filter()
  }

  // —— Oy oralig'i (from–to) — bitta yil ichida. Yoqilsa kumulyativ bilan birga ishlamaydi.
  const rangeMode = ref(Boolean(store.params.month_from && store.params.month_to))
  const monthOptions = computed(() =>
    Utils.monthList.map((m) => ({ label: m.name, value: m.id }))
  )

  const onToggleRange = (v) => {
    rangeMode.value = v
    if (v) {
      store.params.cumulative = false // oraliq va kumulyativ o'zaro istisno
      if (!store.params.month_from) store.params.month_from = 1
      if (!store.params.month_to) store.params.month_to = store.params.month || 12
    } else {
      store.params.month_from = null
      store.params.month_to = null
    }
    filterEvent()
  }

  // to < from bo'lsa — to'g'rilaymiz (tugash boshidan oldin bo'lmasin).
  const onChangeRange = () => {
    const { month_from: f, month_to: t } = store.params
    if (f && t && t < f) store.params.month_to = f
    filterEvent()
  }

  // Ko'p korxona tanlash (select-all daraxt) — accountant/dashboard filtri bilan bir xil.
  const onChangeStructure = (v) => {
    store.params.organizations = v
    store.params.ones_code = null // korxona o'zgardi — 1C kod filtrini bekor qilamiz
    store.params.departments = [] // korxona o'zgardi — bo'lim filtrini ham bekor qilamiz
    filterEvent()
  }

  // Yil boshidan joriy oygacha (kumulyativ) — butun dashboard shu yil 1-oydan
  // tanlangan oygacha jamlanadi.
  const onToggleCumulative = (v) => {
    store.params.cumulative = v
    filterEvent()
  }

  const selectedOrgIds = computed(() =>
    (store.params.organizations || []).map((o) => o?.id ?? o)
  )

  const filterCount = computed(
    () =>
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.ones_code)) +
      Number(Boolean(store.params.departments.length)) +
      Number(Boolean(store.params.cumulative)) +
      Number(rangeMode.value)
  )

  const resetFilter = () => {
    store.params.organizations = []
    store.params.ones_code = null
    store.params.departments = []
    store.params.cumulative = false
    store.params.month_from = null
    store.params.month_to = null
    rangeMode.value = false
    store.structureCheck2 = []
    filterEvent()
  }

  const beforeShow = (v) => {
    if (!v) return
    if (componentStore.structureList.length === 0) componentStore._structures()
  }

  // Strukturani OLDINDAN yuklaymiz — korxona dropdown'i darhol to'la ochilsin.
  onMounted(() => {
    if (componentStore.structureList.length === 0) componentStore._structures()
  })
</script>

<template>
  <UIPageFilter
    :show-search-input="false"
    :search-loading="store.summaryLoading"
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
    </template>

    <template #filterContent>
      <label class="mt-3 text-xs text-textColor3 mb-1 font-medium">{{
        $t('content.organization')
      }}</label>
      <UISelect
        placement="bottom-start"
        :flip="false"
        body-height="min(320px, 42vh)"
        :options="componentStore.structureList"
        :model-v="store.params.organizations"
        @defaultValue="(v) => (store.params.organizations = v)"
        @updateModel="onChangeStructure"
        :checked-val="store.structureCheck2"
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
      <div class="mt-4 flex items-center justify-between gap-3">
        <label class="text-xs text-textColor3 font-medium !mb-0">
          {{ $t('salaryControl.employees.ytd') }}
        </label>
        <n-switch
          size="small"
          :value="store.params.cumulative"
          :disabled="rangeMode"
          @update:value="onToggleCumulative"
        />
      </div>

      <div class="mt-4 flex items-center justify-between gap-3">
        <label class="text-xs text-textColor3 font-medium !mb-0">
          {{ $t('salaryControl.common.rangeMode') }}
        </label>
        <n-switch size="small" :value="rangeMode" @update:value="onToggleRange" />
      </div>
      <div v-if="rangeMode" class="mt-2 flex items-center gap-2">
        <n-select
          size="small"
          :value="store.params.month_from"
          :options="monthOptions"
          :placeholder="$t('salaryControl.common.rangeFrom')"
          @update:value="(v) => { store.params.month_from = v; onChangeRange() }"
        />
        <span class="text-xs text-textColor3">—</span>
        <n-select
          size="small"
          :value="store.params.month_to"
          :options="monthOptions"
          :placeholder="$t('salaryControl.common.rangeTo')"
          @update:value="(v) => { store.params.month_to = v; onChangeRange() }"
        />
      </div>
    </template>
  </UIPageFilter>
</template>

<style scoped></style>
