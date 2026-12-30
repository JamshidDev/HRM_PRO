<script setup>
  // Bir qatorli xabar: ogohlantirish (saqlashni to'xtatmaydi) yoki `danger` — buyruq chiqmaydigan holat.
  import { ErrorCircle16Regular, Warning16Regular } from '@vicons/fluent'
  defineProps({
    text: { type: String, required: true },
    danger: { type: Boolean, default: false },
    small: { type: Boolean, default: false }
  })
</script>

<template>
  <p
    class="flex items-center rounded-md"
    :class="[
      small ? 'gap-1 px-2 py-0.5 text-xs' : 'gap-1.5 px-2.5 py-1 text-sm',
      danger ? 'bg-fig-red-50 text-fig-text-red' : 'bg-fig-chip-amber text-fig-chip-amber-text'
    ]"
    :role="danger ? 'alert' : undefined"
  >
    <n-icon :size="small ? 13 : 16" class="shrink-0" :component="danger ? ErrorCircle16Regular : Warning16Regular" />
    {{ text }}
  </p>
</template>
