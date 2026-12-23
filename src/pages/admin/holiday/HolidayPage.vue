<script setup>
  import { ChevronLeft16Regular, ChevronRight16Regular } from '@vicons/fluent'
  import { UIDeleteConfirm, UIModal, UIPageContent, UIPageFilter } from '@/components/index.js'
  import { useAccountStore, useHolidayStore } from '@/store/modules/index.js'
  import YearCalendar from './ui/YearCalendar.vue'
  import HolidayList from './ui/HolidayList.vue'
  import CreateForm from './ui/createForm.vue'

  const accStore = useAccountStore()
  const store = useHolidayStore()

  const onAdd = (date = null) => {
    if (!accStore.checkAction(accStore.pn.holidaysWrite)) return
    store.openCreate(date)
  }
  const onEdit = (item) => {
    if (!accStore.checkAction(accStore.pn.holidaysWrite)) return
    store.openEdit(item)
  }
  const onDelete = (item) => {
    if (!accStore.checkAction(accStore.pn.holidaysDelete)) return
    store.openDelete(item)
  }

  onMounted(() => {
    if (!accStore.checkAction(accStore.pn.holidaysRead)) return
    store._index()
  })
</script>

<template>
  <UIPageContent>
    <UIPageFilter
      :show-search-input="false"
      :add-permission="accStore.pn.holidaysWrite"
      :show-filter-button="false"
      @on-add="onAdd()"
    >
      <template #filterAction>
        <div
          class="flex h-[34px] items-center gap-1 rounded-lg border border-surface-line bg-surface-section px-1"
        >
          <n-button quaternary circle size="tiny" @click="store.changeYear(-1)">
            <template #icon><n-icon :component="ChevronLeft16Regular" /></template>
          </n-button>
          <span class="w-12 text-center text-sm font-semibold text-textColor1">{{
            store.year
          }}</span>
          <n-button quaternary circle size="tiny" @click="store.changeYear(1)">
            <template #icon><n-icon :component="ChevronRight16Regular" /></template>
          </n-button>
        </div>
      </template>
    </UIPageFilter>

    <n-spin :show="store.loading">
      <div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <YearCalendar @add="onAdd" @edit="onEdit" />
        <!-- Panel balandligi kalendarga teng, ro'yxat ichida scroll bo'ladi. -->
        <div class="relative min-w-0">
          <HolidayList class="xl:absolute xl:inset-0" @edit="onEdit" @delete="onDelete" />
        </div>
      </div>
    </n-spin>

    <UIModal
      v-model:visible="store.visible"
      width="560"
      :title="store.visibleType ? $t('holidayPage.createTitle') : $t('holidayPage.updateTitle')"
    >
      <template #default>
        <CreateForm />
      </template>
    </UIModal>
    <UIDeleteConfirm
      v-model:visible="store.deleteVisible"
      :warning="
        $t('holidayPage.deleteText', {
          name: store.deleteItem?.name,
          date: store.deleteItem?.date?.split('-').reverse().join('.')
        })
      "
      :loading="store.deleteLoading"
      @confirm="store._delete"
    />
  </UIPageContent>
</template>
