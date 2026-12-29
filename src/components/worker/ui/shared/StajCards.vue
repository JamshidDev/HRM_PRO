<script setup>
  import ExperienceAdvice from './ExperienceAdvice.vue'

  // Umumiy / uzluksiz staj kartalari (careerStaj.stajCards natijasi).
  defineProps({
    cards: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    // Uzluksiz staj ogohlantirishi (continuousWarning natijasi).
    advice: { type: Object, default: null }
  })
</script>

<template>
  <div v-if="loading" class="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-busy="true">
    <div
      v-for="i in 2"
      :key="i"
      class="flex h-[56px] flex-col justify-center gap-2 rounded-xl border border-surface-line bg-surface-section px-3"
    >
      <n-skeleton height="10px" width="30%" round />
      <n-skeleton height="14px" width="20%" round />
    </div>
  </div>
  <div v-else-if="cards.length" class="grid grid-cols-1 gap-2 sm:grid-cols-2">
    <div
      v-for="c in cards"
      :key="c.key"
      class="flex flex-col gap-0.5 rounded-xl border border-surface-line bg-surface-section px-3 py-2"
    >
      <div class="flex items-baseline justify-between gap-3 text-[11px] leading-4 text-fig-text-secondary">
        <span class="truncate">{{ c.title }}</span>
        <span v-if="c.hint" class="shrink-0">{{ c.hint }}</span>
      </div>
      <div class="flex items-center gap-1.5">
        <span class="text-sm font-semibold leading-5 text-fig-text-primary">{{ c.value }}</span>
        <ExperienceAdvice v-if="advice && c.key === 'continuous'" :advice="advice" />
      </div>
    </div>
  </div>
</template>
