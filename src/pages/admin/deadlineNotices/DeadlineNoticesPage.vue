<script setup>
  /** «Muddatlar» — ilova tepasidagi ortga sanoq ogohlantirishlarini boshqarish. */
  import { UIModal, UIPageContent, UIPageFilter } from '@/components/index.js'
  import { useAccountStore, useDeadlineNoticeStore } from '@/store/modules/index.js'
  import Table from './ui/Table.vue'
  import CreateForm from './ui/createForm.vue'

  const store = useDeadlineNoticeStore()
  const accStore = useAccountStore()
  const search = ref('')

  onMounted(() => store._index())
</script>

<template>
  <UIPageContent>
    <!-- BACKEND: `deadline-notices-write` yaratilguncha ruxsatlarni boshqaradigan admin o'zgartiradi -->
    <UIPageFilter
      v-model:search="search"
      :add-permission="accStore.pn.permissionsWrite"
      :show-filter-button="false"
      @on-add="store.openCreate()"
    />
    <Table :search="search" />
    <UIModal
      v-model:visible="store.visible"
      width="640"
      :title="$t(store.elementId ? 'deadlineNotices.updateTitle' : 'deadlineNotices.createTitle')"
    >
      <CreateForm />
    </UIModal>
  </UIPageContent>
</template>
