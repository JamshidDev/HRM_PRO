<script setup>
  // Filtr qatoridagi tablar va yil tanlovi.
  import { UISegmentTabs } from '@components'
  import { useAccountStore, useVacationScheduleStore } from '@stores'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()
  const accStore = useAccountStore()

  const tabs = computed(() => [
    // Hujjatlar — alohida ruxsat bilan.
    ...(accStore.checkPermission(accStore.pn.hrVacationScheduleDocsRead)
      ? [{ id: 'docs', name: t('vacationSchedule.tabs.docs') }]
      : []),
    { id: 'list', name: t('vacationSchedule.tabs.list') },
    { id: 'work', name: t('vacationSchedule.tabs.work') }
  ])
</script>

<template>
  <div class="flex min-w-0 items-center gap-2">
    <!-- Yil: Xodim tabida grafik yo'q bo'lsa (Ro'yxat va Hujjatlarda — filtr ichida) -->
    <n-select
      v-if="store.tab === 'work' && !store.activeId"
      class="w-[96px]! shrink-0"
      :value="store.activeYear"
      :options="store.yearOptions"
      :loading="store.yearsLoading"
      :placeholder="$t('content.year')"
      @update:value="store.selectYearValue"
    />
    <div class="min-w-0 overflow-x-auto">
      <UISegmentTabs v-model="store.tab" :tabs="tabs" />
    </div>
  </div>
</template>
