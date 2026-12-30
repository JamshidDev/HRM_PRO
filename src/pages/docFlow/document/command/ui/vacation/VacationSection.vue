<script setup>
  // Karta ichidagi bo'lim: sarlavha, maydonlar va to'ldirilmagan bo'lsa xato matni.
  defineProps({
    title: { type: String, required: true },
    error: { type: String, default: '' }
  })
</script>

<template>
  <section class="flex flex-col gap-1.5 rounded-lg border border-surface-line bg-surface-section px-3 py-2">
    <h4 class="text-sm font-normal leading-6 text-textColor1">{{ title }}</h4>
    <slot />
    <p v-if="error" class="text-sm text-danger">{{ error }}</p>
  </section>
</template>
