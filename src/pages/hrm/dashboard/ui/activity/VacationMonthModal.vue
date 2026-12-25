<script setup>
  // «Batafsil» — oyda ta'tilga chiqqanlarning to'liq ro'yxati: qidiruv va sahifalash.
  import { UIModal, UIMonthSwitcher } from '@/components/index.js'
  import { Search16Regular } from '@vicons/fluent'
  import VacationMonthFilters from './VacationMonthFilters.vue'
  import VacationMonthTable from './VacationMonthTable.vue'
  import { useVacationMonth } from './vacationMonth.js'

  const props = defineProps({
    // Kartada tanlangan oy va tur bilan ochiladi.
    month: { type: String, required: true },
    type: { type: Number, default: null }
  })
  const visible = defineModel('visible', { type: Boolean, default: false })
  const DEBOUNCE_MS = 400

  const { loading, data, query, change, setMonth, setType } = useVacationMonth(20)
  const search = ref('')

  let timer = null
  const runSearch = () => {
    clearTimeout(timer)
    const q = search.value.trim()
    if (visible.value && q !== query.search) change({ search: q })
  }
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(runSearch, DEBOUNCE_MS)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  watch(visible, (v) => {
    if (!v) return
    search.value = ''
    data.value = null
    change({ month: props.month, type: props.type, search: '' })
  })
</script>

<template>
  <UIModal
    v-model:visible="visible"
    :width="1200"
    height="min(88vh, 820px)"
    :title="$t('dashboardPage.vacationMonth.title')"
  >
    <div class="flex h-full min-h-0 flex-col gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <n-input
          v-model:value="search"
          clearable
          size="small"
          class="!w-full sm:!w-[280px]"
          :placeholder="$t('content.search')"
          @keyup.enter="runSearch"
        >
          <template #prefix>
            <n-icon :component="Search16Regular" />
          </template>
        </n-input>
        <UIMonthSwitcher
          class="sm:ml-auto"
          :model-value="query.month"
          @update:model-value="setMonth"
        />
      </div>
      <VacationMonthFilters :data="data" :type="query.type" @type="setType" />
      <div class="min-h-0 flex-1">
        <VacationMonthTable
          paged
          :data="data"
          :loading="loading"
          :highlight="query.search"
          :page="query.page"
          :per-page="query.per_page"
          @change-page="change({ page: $event.page, per_page: $event.per_page })"
          @leave="visible = false"
        />
      </div>
    </div>
  </UIModal>
</template>
