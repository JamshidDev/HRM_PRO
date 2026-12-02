<script setup>
  // Bildirishnomalar ro'yxatining bo'sh / yuklanish / xato holatlari (panel va drawer).
  import { AlertOff24Regular, CloudOff24Regular, Search24Regular } from '@vicons/fluent'

  defineProps({
    // 'loading' | 'empty' | 'notFound' | 'error'
    state: { type: String, required: true },
    // Yuklanishda nechta «soya» qator chizilsin.
    rows: { type: Number, default: 5 }
  })
  defineEmits(['retry'])
</script>

<template>
  <div v-if="state === 'loading'" class="flex flex-col gap-1">
    <div v-for="i in rows" :key="i" class="flex gap-3 px-3 py-2.5">
      <n-skeleton class="!size-10 shrink-0 !rounded-[11px]" />
      <div class="flex-1 flex flex-col gap-1.5 pt-0.5">
        <n-skeleton text class="!w-3/4" />
        <n-skeleton text class="!w-full !h-3" />
        <n-skeleton text class="!w-1/3 !h-3" />
      </div>
    </div>
  </div>

  <!-- Bo'sh / topilmadi / xato — ro'yxat maydonining aynan o'rtasida. -->
  <div v-else class="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6 py-8">
    <div
      class="size-16 rounded-2xl flex items-center justify-center"
      :class="state === 'error' ? 'nls-tile--error' : 'nls-tile'"
    >
      <n-icon size="34" class="nk-bold-icon">
        <CloudOff24Regular v-if="state === 'error'" />
        <Search24Regular v-else-if="state === 'notFound'" />
        <AlertOff24Regular v-else />
      </n-icon>
    </div>
    <p class="mt-4 text-base font-bold text-textColor0">
      <template v-if="state === 'error'">{{ $t('notification.loadError') }}</template>
      <template v-else-if="state === 'notFound'">{{ $t('notification.notFound') }}</template>
      <template v-else>{{ $t('notification.emptyTitle') }}</template>
    </p>
    <p v-if="state === 'empty'" class="mt-1.5 text-sm text-textColor3 max-w-[260px]">
      {{ $t('notification.emptyHint') }}
    </p>
    <n-button v-if="state === 'error'" class="!mt-4" secondary @click="$emit('retry')">
      {{ $t('content.retry') }}
    </n-button>
  </div>
</template>

<style scoped>
  .nls-tile {
    background: var(--surface-ground);
    color: var(--textColor3);
  }
  .nls-tile--error {
    background: color-mix(in srgb, var(--danger-color) 12%, transparent);
    color: var(--danger-color);
  }
</style>
