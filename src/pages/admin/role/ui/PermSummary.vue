<script setup>
  // Yoqilgan ruxsatlar xulosasi: modul → karta → amallar. Modul bosilsa — o'sha tab ochiladi.
  import { TaskListLtr20Regular } from '@vicons/fluent'

  defineProps({
    summary: { type: Array, default: () => [] },
    total: { type: Number, default: 0 }
  })
  const emit = defineEmits(['open'])
  const show = ref(false)
  const open = (tab) => {
    emit('open', tab)
    show.value = false
  }
</script>

<template>
  <n-popover v-model:show="show" trigger="click" placement="top-start" :show-arrow="false" style="padding: 0">
    <template #trigger>
      <n-button secondary>
        <template #icon><n-icon :component="TaskListLtr20Regular" /></template>
        {{ $t('userRole.form.summaryBtn', { n: total }) }}
      </n-button>
    </template>
    <div class="w-[380px] max-w-[90vw]">
      <div class="px-4 pt-3 pb-2 border-b border-surface-line">
        <div class="font-semibold text-sm">{{ $t('userRole.form.summaryTitle') }}</div>
        <div class="text-xs text-textColor3">{{ $t('userRole.form.summaryHint', { n: total }) }}</div>
      </div>
      <div v-if="!summary.length" class="px-4 py-6 text-sm text-center text-textColor3">
        {{ $t('userRole.form.summaryEmpty') }}
      </div>
      <div v-else class="max-h-[55vh] overflow-y-auto py-1">
        <div v-for="m in summary" :key="m.tab" class="ps-module">
          <button type="button" class="ps-module__head" @click="open(m.tab)">
            <span class="font-semibold text-sm truncate">{{ m.label }}</span>
            <span class="ps-module__count">{{ m.count }}</span>
          </button>
          <div v-for="g in m.groups" :key="g.key" class="ps-group">
            <span class="ps-group__name">{{ g.label }}</span>
            <span v-if="g.actions.length" class="ps-group__actions">{{ g.actions.join(', ') }}</span>
          </div>
        </div>
      </div>
    </div>
  </n-popover>
</template>

<style scoped>
  .ps-module {
    padding: 4px 8px 8px;
  }
  .ps-module + .ps-module {
    border-top: 1px solid var(--surface-line);
  }
  .ps-module__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 6px 8px;
    border-radius: 6px;
    color: var(--textColor0);
    text-align: left;
    cursor: pointer;
  }
  .ps-module__head:hover {
    background: var(--fig-chip-brand-bg);
  }
  .ps-module__count {
    flex: none;
    min-width: 22px;
    padding: 0 6px;
    font-size: 11px;
    line-height: 18px;
    text-align: center;
    border-radius: 9px;
    background: var(--fig-chip-brand-bg);
    color: var(--fig-chip-brand-text);
  }
  .ps-group {
    display: flex;
    gap: 6px;
    padding: 1px 8px;
    font-size: 12px;
    line-height: 18px;
  }
  .ps-group__name {
    flex: none;
    max-width: 55%;
    color: var(--textColor1);
  }
  .ps-group__actions {
    min-width: 0;
    color: var(--textColor3);
  }
</style>
