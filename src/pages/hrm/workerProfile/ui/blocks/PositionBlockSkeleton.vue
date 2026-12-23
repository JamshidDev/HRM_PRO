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
    :icon="icons.figBriefcase"
    :watermark="false"
    aria-busy="true"
  >
    <n-skeleton v-if="kind === 'current'" height="14px" width="70%" round />
    <div class="grid w-full grid-cols-3 gap-x-3 gap-y-2">
      <div v-for="i in 6" :key="i" class="flex h-[38px] flex-col justify-center gap-2">
        <n-skeleton height="10px" width="55%" round />
        <n-skeleton height="12px" width="75%" round />
      </div>
    </div>
    <n-skeleton height="46px" :sharp="false" class="mt-auto rounded-xl" />
  </UIFigBlock>
</template>

<style lang="scss" scoped>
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
