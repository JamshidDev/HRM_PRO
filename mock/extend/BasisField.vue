<script setup>
  // «Asos» maydoni: tayyor matn o'zi to'ladi, HR o'zgartirsa hujjatga o'sha matn tushadi.
  import { UIChip } from '@/components/index.js'
  import { ArrowReset20Regular, Edit16Regular, Warning16Regular } from '@vicons/fluent'

  const props = defineProps({ standard: { type: String, required: true } })
  // null — tegilmagan: forma o'zgarsa tayyor matn yangilanadi, tahrirlangani saqlanadi.
  const custom = defineModel('value', { type: String, default: null })
  const text = computed({
    get: () => custom.value ?? props.standard,
    set: (v) => (custom.value = v === props.standard ? null : v)
  })
  const state = computed(() => {
    if (!text.value.trim()) return { tone: 'red', icon: Warning16Regular, label: 'Hujjatda chiqmaydi' }
    if (custom.value == null) return null
    return { tone: 'brand', icon: Edit16Regular, label: "O'zgartirilgan" }
  })
</script>

<template>
  <div class="mt-2 flex flex-col gap-1.5 rounded-md border border-dashed border-surface-line bg-surface-ground px-3 py-2">
    <div class="flex min-h-7 items-center gap-2">
      <span class="text-sm text-textColor1">Asos</span>
      <UIChip v-if="state" :tone="state.tone" :icon="state.icon" compact :label="state.label" />
      <n-button v-if="custom != null" size="small" secondary class="!ml-auto" @click="custom = null">
        <template #icon><n-icon><ArrowReset20Regular /></n-icon></template>
        Tayyor matnni qaytarish
      </n-button>
    </div>
    <n-input v-model:value="text" type="textarea" :autosize="{ minRows: 1, maxRows: 4 }" :maxlength="1000" placeholder="«Asos:» qatori matni" />
  </div>
</template>
