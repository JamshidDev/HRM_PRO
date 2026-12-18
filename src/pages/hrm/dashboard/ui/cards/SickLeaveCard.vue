<script setup>
  // «Kasallik varaqalari»: ochiq varaqalar soni, yil ko'rsatkichlari va eng uzoq ochiq turgan xodimlar.
  import HeadMedicalFile from '@/assets/icons/hrmDashboard/head-medical-file.svg'
  import { UIUser } from '@/components/index.js'
  import ApiService from '@/service/ApiService.js'
  import { useDashboardStore } from '@/store/modules/index.js'
  import FigPanel from '../fig/FigPanel.vue'
  import SickLeaveProgress from './SickLeaveProgress.vue'
  import SickLeaveModal from './SickLeaveModal.vue'
  import { useSickLeaveStats } from './useSickLeaveStats.js'

  const store = useDashboardStore()
  const PER_PAGE = 5

  const loading = ref(false)
  const data = ref(null)
  const modal = reactive({ visible: false, status: 'open' })

  const load = () => {
    loading.value = true
    const params = store.appendParams({ per_page: PER_PAGE })
    ApiService.dashboardService
      ._sickLeaves({ params })
      .then((res) => (data.value = res.data?.data ?? null))
      .catch(() => (data.value = null))
      .finally(() => (loading.value = false))
  }
  // Korxona filtri o'zgarsa qayta yuklanadi.
  watch(() => store.params.organizations.map((o) => o.id).join(','), load, { immediate: true })

  const rows = computed(() => data.value?.items || [])
  const stats = useSickLeaveStats(data)

  const open = (status = 'open') => {
    modal.status = status
    modal.visible = true
  }
</script>

<template>
  <FigPanel
    muted
    tint="red"
    :icon="HeadMedicalFile"
    :title="$t('dashboardPage.disability.sickLeaveTitle')"
    :action-text="$t('content.detail')"
    :inner="false"
    @action="open()"
  >
    <div class="flex min-h-px flex-1 flex-col gap-2 px-1 pb-1">
      <!-- Ko'rsatkichlar: bosilsa oyna shu holat bo'yicha filtrlangan holda ochiladi. -->
      <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <component
          :is="s.status ? 'button' : 'div'"
          v-for="s in stats"
          :key="s.key"
          type="button"
          class="flex min-w-0 items-center gap-2 rounded-xl bg-fig-bg-secondary px-2.5 py-2 text-left"
          :class="s.status && 'cursor-pointer transition-colors hover:bg-fig-bg-tertiary'"
          @click="s.status && open(s.status)"
        >
          <span class="h-7 w-1 shrink-0 rounded-full" :style="{ background: `var(${s.token})` }"></span>
          <span class="flex min-w-0 flex-col">
            <span class="truncate text-[11px] leading-4 text-fig-text-tertiary" :title="s.label">{{ s.label }}</span>
            <n-skeleton v-if="!data && loading" height="18px" width="40px" round class="my-0.5" />
            <span v-else class="text-[18px] leading-6 font-bold tabular-nums" :class="s.cls">{{ s.value }}</span>
          </span>
        </component>
      </div>

      <!-- 126 kundan oshib, hali yopilmagan varaqalar — alohida ogohlantirish. -->
      <button
        v-if="data?.summary?.overdue"
        type="button"
        class="sl-alert flex cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-left text-[12px] leading-4 font-medium"
        @click="open('overdue')"
      >
        {{ $t('dashboardPage.sickLeave.overdueAlert', { n: data.summary.overdue, max: data.max_days }) }} ↗
      </button>

      <div class="flex min-h-px flex-1 flex-col gap-1">
        <template v-if="loading && !rows.length">
          <n-skeleton v-for="i in 3" :key="i" height="52px" class="!rounded-xl" />
        </template>
        <div
          v-else-if="!rows.length"
          class="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-fig-bg-secondary py-8 text-center"
        >
          <span class="text-[13px] font-medium text-fig-text-secondary">{{ $t('dashboardPage.sickLeave.empty') }}</span>
        </div>
        <div
          v-for="r in rows"
          v-else
          :key="r.id"
          class="flex items-center gap-3 rounded-xl bg-fig-bg-secondary px-2.5 py-1.5"
          :class="loading && 'opacity-60'"
        >
          <UIUser
            class="min-w-0 flex-1"
            :data="{
              photo: r.photo,
              lastName: r.last_name,
              firstName: r.first_name,
              middleName: r.middle_name,
              position: r.position
            }"
          />
          <SickLeaveProgress
            compact
            :days="r.days"
            :left="r.left"
            :max-days="data?.max_days"
            :expiring-days="data?.expiring_days"
          />
        </div>
        <button
          v-if="(data?.pagination?.total ?? 0) > rows.length"
          type="button"
          class="mt-auto cursor-pointer self-center pt-1 text-[12px] leading-4 text-fig-text-brand hover:opacity-80"
          @click="open()"
        >
          {{ $t('dashboardPage.sickLeave.showAll', { n: data.pagination.total }) }}
        </button>
      </div>
    </div>

    <SickLeaveModal v-model:visible="modal.visible" :status="modal.status" />
  </FigPanel>
</template>

<style scoped>
  .sl-orange-text {
    color: color-mix(in srgb, var(--fig-icon-orange) 75%, #000);
  }
  .sl-alert {
    background: var(--fig-red-100);
    color: var(--fig-text-red);
  }
</style>
