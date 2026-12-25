<script setup>
  // Oy almashtirgich: ‹ Dekabr 2026 ›
  import { ChevronLeft16Regular, ChevronRight16Regular } from '@vicons/fluent'
  import { monthLabel, shiftMonth } from './vacationMonth.js'

  const month = defineModel('month', { type: String, required: true })
  const btn =
    'flex size-8 cursor-pointer items-center justify-center rounded-[10px] text-fig-text-secondary transition-colors hover:bg-fig-bg-tertiary'
</script>

<template>
  <div class="flex shrink-0 items-center rounded-[10px] bg-fig-bg-secondary">
    <button
      type="button"
      :class="btn"
      :aria-label="$t('dashboardPage.vacationMonth.prevMonth')"
      @click="month = shiftMonth(month, -1)"
    >
      <n-icon size="16"><ChevronLeft16Regular /></n-icon>
    </button>
    <span
      aria-live="polite"
      class="min-w-[112px] text-center text-[13px] leading-[18px] font-medium text-fig-text-primary"
    >
      {{ monthLabel(month) }}
    </span>
    <button
      type="button"
      :class="btn"
      :aria-label="$t('dashboardPage.vacationMonth.nextMonth')"
      @click="month = shiftMonth(month, 1)"
    >
      <n-icon size="16"><ChevronRight16Regular /></n-icon>
    </button>
  </div>
</template>
