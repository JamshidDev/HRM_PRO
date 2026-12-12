<script setup>
  // Ruxsat(lar) ochadigan API method badge'lari + hover'da to'liq ro'yxat.
  import { computed } from 'vue'
  import { endpointsOf, methodsOf } from '../permSearch.js'

  const props = defineProps({
    names: { type: Array, default: () => [] },
    map: { type: Object, default: () => ({}) }
  })
  const list = computed(() => endpointsOf(props.names, props.map))
  const methods = computed(() => methodsOf(list.value))
  const ready = computed(() => Object.keys(props.map).length > 0)
</script>

<template>
  <n-tooltip v-if="methods.length" trigger="hover" placement="left" :style="{ maxWidth: '520px' }">
    <template #trigger>
      <span class="inline-flex gap-0.5 cursor-help">
        <span v-for="m in methods" :key="m" class="perm-method" :class="`perm-method--${m.toLowerCase()}`">{{ m }}</span>
      </span>
    </template>
    <div class="mb-1 text-xs opacity-70">{{ $t('userRole.form.apiCount', { n: list.length }) }}</div>
    <div class="flex max-h-[45vh] flex-col gap-1 overflow-y-auto pr-1 text-xs">
      <div v-for="e in list" :key="e.method + e.path" class="flex gap-1.5">
        <span class="perm-method shrink-0 self-start" :class="`perm-method--${e.method.toLowerCase()}`">{{ e.method }}</span>
        <span class="font-mono break-all">{{ e.path }}</span>
        <span v-if="e.summary" class="opacity-70">· {{ e.summary }}</span>
      </div>
    </div>
  </n-tooltip>
  <n-tooltip v-else-if="ready && names.length" trigger="hover">
    <template #trigger>
      <span class="perm-method perm-method--none cursor-help">{{ $t('userRole.form.noApi') }}</span>
    </template>
    <span class="text-xs">{{ $t('userRole.form.noApiHint') }}</span>
  </n-tooltip>
</template>

<style>
  /* Global: rol formasidagi qidiruv natijalari (topilgan API yo'llari) ham shu badge'ni ishlatadi. */
  .perm-method {
    display: inline-block;
    font-size: 9px;
    font-weight: 700;
    line-height: 14px;
    padding: 0 4px;
    border-radius: 4px;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    white-space: nowrap;
    flex: none;
    background: color-mix(in srgb, currentColor 13%, transparent);
  }
  .perm-method--get { color: #1a7f37; }
  .perm-method--post { color: #1f5fd1; }
  .perm-method--put,
  .perm-method--patch { color: #9a6700; }
  .perm-method--delete { color: #c62828; }
  .perm-method--none { color: var(--textColor3); font-weight: 600; }
  [data-theme='dark'] .perm-method--get { color: #4ade80; }
  [data-theme='dark'] .perm-method--post { color: #7aa7ff; }
  [data-theme='dark'] .perm-method--put,
  [data-theme='dark'] .perm-method--patch { color: #f5c04a; }
  [data-theme='dark'] .perm-method--delete { color: #ff8a8a; }
</style>
