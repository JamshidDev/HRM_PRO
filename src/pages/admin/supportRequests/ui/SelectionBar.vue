<script setup>
  // Tanlangan qator foni: qatordan qatorga siljib o'tadi. Qatorlar balandligi bir xil (--row-item).
  // null — tanlanmagan; -1 — ro'yxat ustidagi «Barchasi» (fon tepaga chiqib ketadi).
  defineProps({ index: { type: Number, default: null } })
</script>

<template>
  <Transition name="support-bar">
    <div v-if="index !== null" class="support-bar" aria-hidden="true" :style="{ '--pos': index }" />
  </Transition>
</template>
