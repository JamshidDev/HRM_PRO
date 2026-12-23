<script setup>
  // Yangi murojaatlar soni — uchala joyda (korxona, sarlavha, tanlagich) bir xil.
  defineProps({
    count: { type: Number, default: 0 },
    // Ro'yxat qatorlarida — och fon: ketma-ket ko'p to'q belgi ko'zni charchatadi.
    soft: { type: Boolean, default: false }
  })
</script>

<template>
  <span
    v-if="count"
    class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums"
    :class="soft ? 'bg-primary/12 text-primary' : 'bg-primary text-white'"
    :title="`${$t('supportRequestsPage.status.new')}: ${count}`"
  >{{ count > 99 ? '99+' : count }}</span>
</template>
