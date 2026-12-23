<script setup>
  import { ErrorCircle24Regular } from '@vicons/fluent'

  // Yuklash xatosi — uchala ustunda bir xil ko'rinish.
  defineEmits(['retry'])
</script>

<template>
  <div class="flex flex-col items-center gap-3 px-6 py-16 text-center">
    <n-icon size="28" class="text-textColor3"><ErrorCircle24Regular /></n-icon>
    <span class="text-sm text-textColor2">{{ $t('supportRequestsPage.loadError') }}</span>
    <n-button size="small" @click="$emit('retry')">{{ $t('content.retry') }}</n-button>
  </div>
</template>
