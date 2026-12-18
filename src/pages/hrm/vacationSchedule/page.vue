<script setup>
  // Ta'tillar grafigi: tanlangan yil bo'yicha «Ro'yxat», «Ishlash» va «Hujjatlar» tablari.
  import { NoDataPicture, UIPageContent, UIPageFilter } from '@components'
  import { useAccountStore, useVacationScheduleStore } from '@stores'
  import { Filter, ListTab, ScheduleSwitch, Table, WorkTab } from './ui'

  const store = useVacationScheduleStore()
  const accStore = useAccountStore()

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.hrVacationScheduleRead)) return
    // Menyudan kirilganda doim «Hujjatlar» tabi ochiladi.
    store.tab = 'docs'
    store._years()
    store._index()
  })
</script>

<template>
  <UIPageContent>
    <template v-if="store.tab === 'docs'">
      <Filter>
        <template #bar><ScheduleSwitch /></template>
      </Filter>
      <Table />
    </template>
    <template v-else-if="!store.yearsLoading && !store.activeId">
      <UIPageFilter
        :show-search-input="false"
        :show-add-button="false"
        :show-filter-button="false"
      >
        <template #filterBefore><ScheduleSwitch /></template>
      </UIPageFilter>
      <NoDataPicture
        :title="$t('vacationSchedule.empty')"
        :hint="$t('vacationSchedule.emptyHint')"
      />
    </template>
    <ListTab v-else-if="store.tab === 'list'" />
    <WorkTab v-else-if="store.tab === 'work'" />
  </UIPageContent>
</template>
