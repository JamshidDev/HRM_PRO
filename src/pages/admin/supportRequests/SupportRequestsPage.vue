<script setup>
  import { UIPageContent } from '@/components/index.js'
  import { useAccountStore, useSupportRequestStore } from '@/store/modules/index.js'
  import OrganizationList from './ui/OrganizationList.vue'
  import RequestList from './ui/RequestList.vue'
  import RequestDetail from './ui/RequestDetail.vue'
  import TemplatesModal from './ui/TemplatesModal.vue'

  const store = useSupportRequestStore()
  const accStore = useAccountStore()
  const canWrite = computed(() => accStore.checkPermission(accStore.pn.supportRequestsWrite))

  onMounted(() => {
    if (!accStore.checkPermission(accStore.pn.supportRequestsRead)) return
    store.close()
    store._organizations()
    store._index()
    if (canWrite.value) store._templates()
  })
</script>

<template>
  <UIPageContent>
    <div
      class="grid h-[calc(100dvh-200px)] min-h-[420px] grid-rows-[auto_minmax(0,1fr)] gap-3 lg:h-[calc(100dvh-168px)] lg:grid-cols-[240px_340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]"
    >
      <div
        class="min-h-0 lg:rounded-2xl lg:border lg:border-surface-line lg:bg-surface-section"
        :class="store.selectedId && 'hidden lg:block'"
      >
        <OrganizationList />
      </div>
      <div
        class="min-h-0 overflow-hidden rounded-2xl border border-surface-line bg-surface-section"
        :class="store.selectedId && 'hidden lg:block'"
      >
        <RequestList />
      </div>
      <div
        class="min-h-0 overflow-hidden rounded-2xl border border-surface-line bg-surface-section"
        :class="store.selectedId ? 'row-span-2 lg:row-span-1' : 'hidden lg:block'"
      >
        <RequestDetail />
      </div>
    </div>
    <TemplatesModal v-if="canWrite" />
  </UIPageContent>
</template>
