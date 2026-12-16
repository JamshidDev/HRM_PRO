<script setup>
  // «Ko'rish» — BS ta'til limitining to'liq ro'yxati: qidiruv va sahifalash bilan.
  import { UIModal } from '@/components/index.js'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import { Search16Regular } from '@vicons/fluent'
  import UnpaidLeaveRow from './UnpaidLeaveRow.vue'

  const visible = defineModel('visible', { type: Boolean, default: false })
  const store = useDashboardStore()
  const PER_PAGE = 20

  const loading = ref(false)
  const data = ref(null)
  const page = ref(1)
  const search = ref('')

  const load = () => {
    loading.value = true
    const params = store.appendParams({ page: page.value, per_page: PER_PAGE, search: search.value.trim() || undefined })
    ApiService.dashboardService
      ._unpaidLeaveUsage({ params })
      .then((res) => (data.value = res.data?.data ?? null))
      .catch(() => (data.value = null))
      .finally(() => (loading.value = false))
  }

  // Oyna ochilganda boshidan; qidiruv yozilganda 400ms kutib birinchi sahifadan.
  watch(visible, (v) => {
    if (!v) return
    page.value = 1
    search.value = ''
    load()
  })
  let timer = null
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      page.value = 1
      load()
    }, 400)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  const limit = computed(() => data.value?.limit ?? 90)
  const total = computed(() => data.value?.pagination?.total ?? 0)
  const items = computed(() => data.value?.items || [])
  const onPage = (p) => {
    page.value = p
    load()
  }
</script>

<template>
  <UIModal v-model:visible="visible" :width="840" :title="$t('dashboardPage.today.unpaid.modalTitle', { year: data?.year ?? '' })">
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <n-input v-model:value="search" clearable size="small" style="width: 280px" :placeholder="$t('content.search')">
          <template #prefix>
            <n-icon :component="Search16Regular" />
          </template>
        </n-input>
        <span class="ml-auto text-[12px] text-fig-text-tertiary">
          {{ $t('dashboardPage.today.unpaid.subtitle', { year: data?.year ?? '', limit }) }}
        </span>
      </div>

      <div class="flex min-h-[200px] flex-col gap-1">
        <template v-if="loading && !items.length">
          <n-skeleton v-for="i in 8" :key="i" height="44px" class="!rounded-lg" />
        </template>
        <div v-else-if="!items.length" class="py-10 text-center text-[13px] text-fig-text-tertiary">
          {{ $t('content.no-data') }}
        </div>
        <UnpaidLeaveRow
          v-for="(r, i) in items"
          v-else
          :key="r.worker_id"
          :row="r"
          :limit="limit"
          :index="(page - 1) * PER_PAGE + i + 1"
          :dimmed="loading"
        />
      </div>

      <div v-if="total > PER_PAGE" class="flex justify-end">
        <n-pagination :page="page" :page-size="PER_PAGE" :item-count="total" :page-slot="7" @update:page="onPage" />
      </div>
    </div>
  </UIModal>
</template>
