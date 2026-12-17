<script setup>
  // Dashboard FigPanel uslubidagi karta: ikonka chipi + sarlavha, ichida bg-secondary qatlam.
  defineProps({
    title: { type: String, default: '' },
    icon: { type: [Object, Function], default: null },
    tint: { type: String, default: 'blue' },
    inner: { type: Boolean, default: true },
    innerClass: { type: String, default: 'p-3' }
  })
  const tints = {
    blue: 'bg-fig-blue-100 text-fig-text-brand',
    green: 'bg-fig-green-100 text-fig-chip-green-text',
    amber: 'bg-fig-amber-100 text-fig-chip-amber-text',
    indigo: 'bg-fig-indigo-100 text-fig-chip-indigo-text',
    red: 'bg-fig-red-100 text-fig-text-red'
  }
</script>

<template>
  <div class="flex min-w-0 flex-col rounded-2xl bg-fig-block px-1 pb-1 shadow-card">
    <div class="flex min-h-[44px] w-full items-center gap-2 py-2 pr-2 pl-2">
      <span v-if="icon" class="shrink-0 rounded-lg p-1" :class="tints[tint]">
        <n-icon :size="20" class="flex"><component :is="icon" /></n-icon>
      </span>
      <p class="min-w-0 flex-1 truncate text-sm leading-[18px] font-medium text-fig-text-secondary">
        {{ title }}
      </p>
      <slot name="header-extra" />
    </div>
    <div v-if="inner" class="flex flex-col rounded-xl bg-fig-bg-secondary" :class="innerClass">
      <slot />
    </div>
    <slot v-else />
  </div>
</template>
