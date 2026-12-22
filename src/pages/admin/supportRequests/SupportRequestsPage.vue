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
  <div class="h-full!">
    <UIPageContent class="h-full!">
      <!-- Jonli chat kabi bitta panel: korxonalar, murojaatlar, yozishma. -->
      <div
        class="support-grid flex h-[calc(100dvh-60px)] min-h-[420px] overflow-hidden rounded-[20px] border border-surface-line/50 bg-surface-section md:h-auto md:min-h-0 md:flex-1"
      >
        <OrganizationList class="hidden w-[240px] shrink-0 border-r border-surface-line/60 xl:flex 2xl:w-[280px]" />
        <RequestList
          class="w-full lg:flex lg:w-[340px] lg:shrink-0 lg:border-r lg:border-surface-line/60 2xl:w-[380px]"
          :class="store.selectedId ? 'hidden' : 'flex'"
          :can-write="canWrite"
        />
        <RequestDetail
          class="min-w-0 flex-1 lg:flex"
          :class="store.selectedId ? 'flex' : 'hidden'"
          :can-write="canWrite"
        />
      </div>
      <TemplatesModal v-if="canWrite" />
    </UIPageContent>
  </div>
</template>

<style scoped>
  /* Yagona to'r: uchala ustunda qatorlar va chekkalar shu o'lchamlardan olinadi. */
  .support-grid {
    --row-head: 64px;
    --row-tool: 56px;
    --row-item: 80px;
    --row-foot: 68px;
  }
  .support-grid :deep(.grid-head),
  .support-grid :deep(.grid-tool),
  .support-grid :deep(.grid-item),
  .support-grid :deep(.grid-foot) {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding-inline: 16px;
    border-bottom: 1px solid color-mix(in srgb, var(--surface-line) 60%, transparent);
  }
  .support-grid :deep(.grid-head) {
    height: var(--row-head);
  }
  .support-grid :deep(.grid-tool) {
    height: var(--row-tool);
  }
  .support-grid :deep(.grid-item) {
    height: var(--row-item);
  }
  .support-grid :deep(.grid-foot) {
    min-height: var(--row-foot);
    border-top: 1px solid color-mix(in srgb, var(--surface-line) 60%, transparent);
    border-bottom: 0;
  }
  .support-grid :deep(.grid-tool .n-input),
  .support-grid :deep(.grid-tool .n-base-selection) {
    --n-height: 36px !important;
  }
  .support-grid :deep(.grid-tool .seg-tabs) {
    width: 100%;
  }
  .support-grid :deep(.grid-tool [role='radiogroup']) {
    width: 100%;
    height: 36px;
  }
  .support-grid :deep(.grid-press) {
    cursor: pointer;
    text-align: left;
    outline: none;
    transition: background-color 0.2s ease;
  }
  .support-grid :deep(.grid-press:hover) {
    background-color: color-mix(in srgb, var(--primary-color) 6%, transparent);
  }
  .support-grid :deep(.grid-press.is-selected) {
    background-color: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }
  .support-grid :deep(.grid-press:focus-visible) {
    box-shadow: inset 0 0 0 2px var(--primary-color);
  }
</style>
