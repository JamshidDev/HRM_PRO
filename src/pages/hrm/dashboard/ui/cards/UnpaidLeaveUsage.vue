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

    <div class="ul-list flex flex-col gap-1 overflow-y-auto pr-1">
      <template v-if="loading && !rows.length">
        <n-skeleton v-for="i in 4" :key="i" height="44px" class="!rounded-lg" />
      </template>
      <div v-else-if="!rows.length" class="flex flex-1 items-center justify-center py-10 text-[13px] text-fig-text-tertiary">
        {{ $t('content.no-data') }}
      </div>
      <UnpaidLeaveRow v-for="r in rows" v-else :key="r.worker_id" :row="r" :limit="limit" :dimmed="loading" />
    </div>

    <UnpaidLeaveModal v-model:visible="modalVisible" />
  </div>
</template>

<style scoped>
  /* Karta balandligi qo'shni kartaga teng qolsin — ro'yxat ichida skroll. */
  .ul-list {
    max-height: 204px;
  }
</style>
