<script setup>
  // Ruxsat(lar) ochadigan API method badge'lari + hover'da to'liq ro'yxat.
  import { computed } from 'vue'

  const props = defineProps({
    names: { type: Array, default: () => [] },
    map: { type: Object, default: () => ({}) }
  })
  const ORDER = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  const list = computed(() => {
    const seen = new Set()
    return props.names
      .flatMap((n) => props.map[n] ?? [])
      .filter((e) => !seen.has(e.method + e.path) && seen.add(e.method + e.path))
  })
  const methods = computed(() => {
    const set = new Set(list.value.map((e) => e.method))
    return ORDER.filter((m) => set.has(m))
  })
  const ready = computed(() => Object.keys(props.map).length > 0)
</script>

<template>
  <n-tooltip v-if="methods.length" trigger="hover" placement="left" :style="{ maxWidth: '520px' }">
    <template #trigger>
      <span class="inline-flex gap-0.5 cursor-help">
        <span v-for="m in methods" :key="m" class="perm-method" :class="`perm-method--${m.toLowerCase()}`">{{ m }}</span>
      </span>
    </template>
    <div class="mb-1 text-xs opacity-70">API: {{ list.length }}</div>
    <div class="flex max-h-[45vh] flex-col gap-1 overflow-y-auto pr-1 text-xs">
      <div v-for="e in list" :key="e.method + e.path" class="flex gap-1.5">
        <span class="perm-method shrink-0 self-start" :class="`perm-method--${e.method.toLowerCase()}`">{{ e.method }}</span>
        <span class="font-mono break-all">{{ e.path }}</span>
        <span v-if="e.summary" class="opacity-70">— {{ e.summary }}</span>
      </div>
    </div>
  </n-tooltip>
  <n-tooltip v-else-if="ready && names.length" trigger="hover">
    <template #trigger>
      <span class="perm-method perm-method--none cursor-help">API yo'q</span>
    </template>
    <span class="text-xs">Endpoint dekoratorida ishlatilmaydi — servis ichida yoki menyu uchun tekshiriladi</span>
  </n-tooltip>
</template>

<style scoped>
  .perm-method {
    font-size: 9px;
    font-weight: 700;
    line-height: 14px;
    padding: 0 4px;
    border-radius: 4px;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  }
  .perm-method--get { background: #e7f6ec; color: #1a7f37; }
  .perm-method--post { background: #e6f0ff; color: #1f5fd1; }
  .perm-method--put,
  .perm-method--patch { background: #fff4e0; color: #9a6700; }
  .perm-method--delete { background: #fde8e8; color: #c62828; }
  .perm-method--none { background: rgba(128, 128, 128, 0.12); color: var(--textColor3); font-weight: 600; }
</style>
