<script setup>
  // Ta'tillar grafigi: tanlangan yil bo'yicha «Hujjatlar», «Ro'yxat» va «Xodim» tablari.
  import { NoDataPicture, UIPageContent, UIPageFilter } from '@components'
  import { useAccountStore, useVacationScheduleStore } from '@stores'
  import { DocsTab, ListTab, ScheduleSwitch, WorkTab } from './ui'

  const store = useVacationScheduleStore()
  const accStore = useAccountStore()

  // Tablar paneli o'tishdan tashqarida qotib turadi; kengligi tab filtrlariga joy sifatida beriladi.
  const switchRef = ref(null)
  const switchW = ref(0)
  let ro = null
  // Slide yo'nalishi: tab tartibi bo'yicha.
  const ORDER = ['docs', 'list', 'work']
  const slide = ref('vs-slide-left')
  watch(
    () => store.tab,
    (to, from) => {
      slide.value = ORDER.indexOf(to) >= ORDER.indexOf(from) ? 'vs-slide-left' : 'vs-slide-right'
    }
  )
  onBeforeUnmount(() => ro?.disconnect())

  onMounted(() => {
    ro = new ResizeObserver(([e]) => (switchW.value = Math.ceil(e.contentRect.width)))
    if (switchRef.value) ro.observe(switchRef.value)
    if (!accStore.checkAction(accStore.pn.hrVacationScheduleRead)) return
    // Menyudan kirilganda doim «Hujjatlar» tabi ochiladi.
    store.tab = 'docs'
    store._years()
  })
</script>

<template>
  <UIPageContent>
    <div class="vs-page" :style="{ '--vs-switch-w': `${switchW}px` }">
      <div ref="switchRef" class="vs-switch">
        <ScheduleSwitch />
      </div>
      <Transition :name="slide" mode="out-in">
        <div v-if="store.tab === 'docs'" key="docs" class="vs-tab">
          <DocsTab />
        </div>
        <div v-else-if="store.tab === 'work' && !store.yearsLoading && !store.activeId" key="empty" class="vs-tab">
          <UIPageFilter :show-search-input="false" :show-add-button="false" :show-filter-button="false">
            <template #filterBefore><div class="vs-switch-gap" /></template>
          </UIPageFilter>
          <NoDataPicture :title="$t('vacationSchedule.empty')" :hint="$t('vacationSchedule.emptyHint')" />
        </div>
        <div v-else-if="store.tab === 'list'" key="list" class="vs-tab">
          <ListTab />
        </div>
        <div v-else-if="store.tab === 'work'" key="work" class="vs-tab">
          <WorkTab />
        </div>
      </Transition>
    </div>
  </UIPageContent>
</template>

<style scoped>
  .vs-page {
    position: relative;
    display: flex;
    flex: 1 1 0%;
    min-height: 0;
    flex-direction: column;
    overflow-x: clip;
  }

  .vs-tab {
    display: flex;
    flex: 1 1 0%;
    min-height: 0;
    flex-direction: column;
    gap: 16px;
  }

  /* Mobilda panel oddiy oqimda, desktopda filtr qatorining chap chetida. */
  .vs-switch {
    margin-bottom: 12px;
  }

  @media (min-width: 768px) {
    .vs-switch {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 5;
      display: flex;
      align-items: center;
      height: 36px;
      margin-bottom: 0;
    }
  }

  /* Sarlavha qatori: barcha boshqaruvlar tablar balandligida (36px). */
  .vs-page :deep(.ui-filter-bar .n-button),
  .vs-page :deep(.ui-filter-bar .n-input) {
    --n-height: 36px !important;
    height: 36px;
  }

  .vs-page :deep(.ui-filter-bar .n-input .n-input-wrapper) {
    align-items: center;
  }

  .vs-slide-left-enter-active,
  .vs-slide-left-leave-active,
  .vs-slide-right-enter-active,
  .vs-slide-right-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }

  .vs-slide-left-enter-from,
  .vs-slide-right-leave-to {
    opacity: 0;
    transform: translateX(24px);
  }

  .vs-slide-left-leave-to,
  .vs-slide-right-enter-from {
    opacity: 0;
    transform: translateX(-24px);
  }
</style>

<style>
  /* Tab filtrlarida tablar paneli egallagan joy. */
  .vs-switch-gap {
    display: none;
    flex-shrink: 0;
    width: var(--vs-switch-w, 0px);
  }

  @media (min-width: 768px) {
    .vs-switch-gap {
      display: block;
    }
  }
</style>
