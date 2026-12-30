<script setup>
  // Bir qatorli ogohlantirish — saqlashni to'xtatmaydi.
  import { Warning16Regular } from '@vicons/fluent'
  defineProps({ text: { type: String, required: true } })
</script>

<template>
  <p class="flex items-center gap-1.5 rounded-md bg-fig-chip-amber px-2.5 py-1 text-sm text-fig-chip-amber-text">
    <n-icon size="16" class="shrink-0" :component="Warning16Regular" />
    {{ text }}
  </p>
</template>
