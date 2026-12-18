<script setup>
  // Filtr qatoridagi tablar (Ro'yxat / Ishlash / Hujjatlar) va yil tanlovi.
  import { UISegmentTabs } from '@components'
  import { useVacationScheduleStore } from '@stores'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global
  const store = useVacationScheduleStore()

  const tabs = computed(() => [
    { id: 'docs', name: t('vacationSchedule.tabs.docs') },
    { id: 'list', name: t('vacationSchedule.tabs.list') },
    { id: 'work', name: t('vacationSchedule.tabs.work') }
  ])
  const yearOptions = computed(() => store.years.map((v) => ({ label: `${v.year}`, value: v.id })))
</script>

<template>
  <div class="flex min-w-0 items-center gap-2">
    <div class="min-w-0 overflow-x-auto">
      <UISegmentTabs v-model="store.tab" :tabs="tabs" />
    </div>
    <n-select
      v-if="store.tab !== 'docs'"
      class="w-[96px]! shrink-0"
      :value="store.activeId"
      :options="yearOptions"
      :loading="store.yearsLoading"
      :placeholder="$t('content.year')"
      @update:value="store.selectYear"
    />
  </div>
</template>
