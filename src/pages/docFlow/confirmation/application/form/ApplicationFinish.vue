<script setup>
  import { CheckmarkCircle32Filled } from '@vicons/fluent'
</script>

<template>
  <!-- Natija oyna o'rtasida; ranglar mavzu o'zgaruvchilaridan (qorong'i rejimda ham to'g'ri). -->
  <div class="app-finish">
    <n-icon size="60" class="text-success">
      <CheckmarkCircle32Filled />
    </n-icon>
    <div class="text-lg font-medium text-textColor0 mt-3">
      {{ $t('applicationPage.succeedApplication') }}
    </div>
    <div class="text-sm text-textColor3 mt-1">{{ $t('applicationPage.applicationTime') }}</div>
  </div>
</template>

<style scoped>
  .app-finish {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    min-height: min(440px, calc(100vh - 360px));
    padding: 0 16px;
  }
</style>
