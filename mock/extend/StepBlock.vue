<script setup>
  // Forma bo'limi; `ok` — to'ldirilgan, xato matni ko'rsatilmaydi.
  defineProps({
    title: { type: String, required: true },
    ok: { type: Boolean, default: false },
    error: { type: String, default: '' }
  })
</script>

<template>
  <section class="flex flex-col gap-1.5 rounded-lg border border-surface-line bg-surface-section px-3 py-2">
    <h4 class="text-sm font-normal leading-6 text-textColor1">{{ title }}</h4>
    <slot />
    <p v-if="error && !ok" class="text-sm text-danger">{{ error }}</p>
  </section>
</template>
