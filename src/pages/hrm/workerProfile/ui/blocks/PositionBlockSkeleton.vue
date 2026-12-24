<script setup>
  import icons from '@/assets/icons'
  import { UIFigBlock } from '@/components/index.js'

  /** `PositionBlock` yuklanguncha — sarlavhasi va balandligi bir xil, sahifa sakramaydi. */
  defineProps({
    kind: { type: String, required: true }
  })
  const P = 'workerProfile.position'
</script>

<template>
  <UIFigBlock
    class="position-skeleton"
    :title="$t(kind === 'contract' ? `${P}.contractTitle` : `${P}.currentTitle`)"
    :icon="kind === 'contract' ? icons.figFile : icons.figBriefcase"
    :watermark="false"
    aria-busy="true"
  >
    <div class="flex h-[22px] w-full items-center">
      <n-skeleton height="14px" :width="kind === 'contract' ? '20%' : '70%'" round />
    </div>
    <div
      class="position-skeleton__grid grid w-full gap-x-4 gap-y-2.5 rounded-xl px-3 py-2.5"
      :class="kind === 'contract' ? 'grid-cols-2' : 'grid-cols-3'"
    >
      <div v-for="i in kind === 'contract' ? 4 : 6" :key="i" class="flex h-9 flex-col justify-center gap-2">
        <n-skeleton height="10px" width="55%" round />
        <n-skeleton height="12px" width="75%" round />
      </div>
    </div>
    <n-skeleton height="46px" :sharp="false" class="mt-auto rounded-xl" />
  </UIFigBlock>
</template>

<style lang="scss" scoped>
  .position-skeleton__grid {
    background: var(--fig-bg-secondary);
  }

  .position-skeleton {
    height: 100%;
    border-radius: 20px;

    :deep(.fig-block__header) {
      min-height: 32px;
      padding: 4px 12px;
      border-radius: 16px 16px 4px 4px;
    }

    :deep(.fig-block__body) {
      flex: 1;
      gap: 8px;
      padding: 8px 12px;
    }
  }
</style>
