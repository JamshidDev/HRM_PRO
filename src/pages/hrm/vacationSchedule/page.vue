<script setup>
  // Ta'tillar grafigi: tanlangan yil bo'yicha «Hujjatlar», «Ro'yxat» va «Xodim» tablari.
  import { NoDataPicture, UIPageContent, UIPageFilter } from '@components'
  import { useAccountStore, useVacationScheduleStore } from '@stores'
  import { DocsTab, ListTab, ScheduleSwitch, WorkTab } from './ui'

  const store = useVacationScheduleStore()
  const accStore = useAccountStore()

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.hrVacationScheduleRead)) return
    // Menyudan kirilganda doim «Hujjatlar» tabi ochiladi.
    store.tab = 'docs'
    store._years()
  })
</script>

<template>
  <UIPageContent>
    <!-- Tablar almashganda silliq o'tish (fade) -->
    <Transition name="vs-fade" mode="out-in">
      <div v-if="store.tab === 'docs'" key="docs" class="vs-tab">
        <DocsTab />
      </div>
      <div v-else-if="store.tab === 'work' && !store.yearsLoading && !store.activeId" key="empty" class="vs-tab">
        <UIPageFilter
          :show-search-input="false"
          :show-add-button="false"
          :show-filter-button="false"
        >
          <template #filterAction><ScheduleSwitch /></template>
        </UIPageFilter>
        <NoDataPicture
          :title="$t('vacationSchedule.empty')"
          :hint="$t('vacationSchedule.emptyHint')"
        />
      </div>
      <div v-else-if="store.tab === 'list'" key="list" class="vs-tab">
        <ListTab />
      </div>
      <div v-else-if="store.tab === 'work'" key="work" class="vs-tab">
        <WorkTab />
      </div>
    </Transition>
  </UIPageContent>
</template>

<style scoped>
  .vs-tab {
    display: flex;
    flex: 1 1 0%;
    min-height: 0;
    flex-direction: column;
    gap: 16px;
  }

  .vs-fade-enter-active,
  .vs-fade-leave-active {
    transition: opacity 0.15s ease;
  }

  .vs-fade-enter-from,
  .vs-fade-leave-to {
    opacity: 0;
  }
</style>
