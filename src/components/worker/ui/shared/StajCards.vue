<script setup>
  // Umumiy / uzluksiz staj kartalari (careerStaj.stajCards natijasi).
  defineProps({ cards: { type: Array, default: () => [] } })
</script>

<template>
  <div v-if="cards.length" class="grid grid-cols-1 gap-2 sm:grid-cols-2">
    <div
      v-for="c in cards"
      :key="c.key"
      class="flex flex-col gap-0.5 rounded-xl border border-surface-line bg-surface-section px-3 py-2"
    >
      <div class="flex items-baseline justify-between gap-3 text-[11px] leading-4 text-fig-text-secondary">
        <span class="truncate">{{ c.title }}</span>
        <span v-if="c.hint" class="shrink-0">{{ c.hint }}</span>
      </div>
      <span class="text-sm font-semibold leading-5 text-fig-text-primary">{{ c.value }}</span>
    </div>
  </div>
</template>
