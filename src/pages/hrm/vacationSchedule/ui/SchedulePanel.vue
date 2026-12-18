<script setup>
  // Jadval kartasi (UITable) uslubidagi panel: 1px chegara, 20px radius, ichida bg-secondary qatlam.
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
  <div class="schedule-panel flex min-w-0 flex-col bg-surface-section p-1">
    <div class="flex min-h-[40px] w-full items-center gap-2 px-2 py-1.5">
      <!-- Chip aniq 28x28: n-icon inline-block bo'lgani uchun span qator balandligini olmasin -->
      <span
        v-if="icon"
        class="flex size-7 shrink-0 items-center justify-center rounded-lg leading-none"
        :class="tints[tint]"
      >
        <n-icon :size="18"><component :is="icon" /></n-icon>
      </span>
      <p class="min-w-0 flex-1 truncate text-sm leading-[18px] font-semibold text-fig-text-primary">
        {{ title }}
      </p>
      <slot name="header-extra" />
    </div>
    <div v-if="inner" class="flex flex-col rounded-2xl bg-fig-bg-secondary" :class="innerClass">
      <slot />
    </div>
    <slot v-else />
  </div>
</template>

<style>
  /* Global: tungi va Minimal uslub selektorlari html atributiga bog'liq */
  .schedule-panel {
    border: 1px solid var(--table-border);
    border-radius: 20px;
  }

  :root[data-theme='dark'] .schedule-panel {
    border-color: var(--surface-line);
  }

  :root:not([data-theme='dark'])[data-ui-style='minimal'] .schedule-panel {
    border-color: var(--surface-line);
    border-radius: 12px;
  }
</style>
