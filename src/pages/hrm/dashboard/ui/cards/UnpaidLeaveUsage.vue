<script setup>
  // «BS ta'til limiti» tabi: joriy yil ish haqi saqlanmaydigan ta'til kunlari, eng ko'pi tepada (limit 90).
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import UnpaidLeaveRow from './UnpaidLeaveRow.vue'
  import UnpaidLeaveModal from './UnpaidLeaveModal.vue'

  const store = useDashboardStore()
  // Kartada faqat top-10; to'liq ro'yxat «Ko'rish» oynasida.
  const PER_PAGE = 10

  const loading = ref(false)
  const data = ref(null)
  const modalVisible = ref(false)

  const load = () => {
    loading.value = true
    const params = store.appendParams({ per_page: PER_PAGE })
    ApiService.dashboardService
      ._unpaidLeaveUsage({ params })
      .then((res) => (data.value = res.data?.data ?? null))
      .catch(() => (data.value = null))
      .finally(() => (loading.value = false))
  }
  // Korxona filtri o'zgarsa qayta yuklanadi.
  watch(() => store.params.organizations.map((o) => o.id).join(','), load, { immediate: true })

  const limit = computed(() => data.value?.limit ?? 90)
  const rows = computed(() => data.value?.items || [])
</script>

<template>
  <div class="flex min-h-px flex-1 flex-col gap-2 px-2 pb-2">
    <div class="flex items-center gap-2">
      <p class="min-w-0 flex-1 truncate text-[12px] leading-4 text-fig-text-tertiary">
        {{ $t('dashboardPage.today.unpaid.subtitle', { year: data?.year ?? new Date().getFullYear(), limit }) }}
      </p>
      <!-- Boshqa kartalardagi «Batafsil ↗» havolasi bilan bir xil uslub. -->
      <button
        type="button"
        class="shrink-0 cursor-pointer pr-1 pl-2 text-[12px] leading-4 whitespace-nowrap text-fig-text-brand transition-opacity hover:opacity-80"
        @click="modalVisible = true"
      >
        {{ $t('content.view') }} ↗
      </button>
    </div>

    <!-- DAS-21175: ro'yxat karta balandligini o'zi belgilamaydi (absolute skroll) — karta qo'shni
         karta bilan teng turadi, ro'yxat ichida skroll; juda past kartada ham kamida ~3 qator ko'rinadi. -->
    <div class="ul-list-box relative flex-1">
      <div class="absolute inset-0 flex flex-col gap-1.5 overflow-y-auto pr-1">
        <template v-if="loading && !rows.length">
          <div v-for="i in 4" :key="i" class="@container flex items-center gap-3 rounded-xl bg-fig-bg-secondary px-3 py-2">
            <n-skeleton circle :width="40" :height="40" />
            <div class="flex flex-1 flex-col gap-1.5">
              <n-skeleton height="12px" :width="`${45 + ((i * 7) % 25)}%`" round />
              <n-skeleton height="10px" :width="`${30 + ((i * 11) % 20)}%`" round />
            </div>
            <div class="flex w-[84px] flex-col items-end gap-1.5 @[400px]:w-[150px]">
              <n-skeleton height="16px" width="56px" round />
              <n-skeleton height="6px" round />
            </div>
          </div>
        </template>
        <div v-else-if="!rows.length" class="flex flex-1 items-center justify-center py-10 text-[13px] text-fig-text-tertiary">
          {{ $t('content.no-data') }}
        </div>
        <UnpaidLeaveRow v-for="r in rows" v-else :key="r.worker_id" :row="r" :limit="limit" :dimmed="loading" />
      </div>
    </div>

    <UnpaidLeaveModal v-model:visible="modalVisible" />
  </div>
</template>

<style scoped>
  .ul-list-box {
    min-height: 196px;
  }
</style>
