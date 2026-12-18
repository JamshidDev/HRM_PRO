<script setup>
  // Ochiq varaqa: nechanchi kun, limitgacha bar va qolgan kun (muddati yaqin — sariq, o'tgan — qizil).
  const props = defineProps({
    days: { type: Number, required: true },
    left: { type: Number, required: true },
    maxDays: { type: Number, default: 126 },
    expiringDays: { type: Number, default: 4 },
    compact: Boolean
  })

  const zone = computed(() => (props.left < 0 ? 'over' : props.left <= props.expiringDays ? 'near' : 'ok'))
  const percent = computed(() => Math.min(100, Math.round((props.days / props.maxDays) * 100)))
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1" :class="compact ? 'w-[132px] shrink-0' : 'w-full'">
    <div class="flex items-baseline justify-between gap-2 whitespace-nowrap">
      <span class="text-[12px] leading-4 font-semibold text-fig-text-primary tabular-nums">
        {{ $t('dashboardPage.sickLeave.dayOf', { n: days }) }}
      </span>
      <span class="slp-left text-[11px] leading-4 font-medium tabular-nums" :class="`slp-${zone}`">
        {{
          left < 0
            ? $t('dashboardPage.sickLeave.lateBy', { n: -left })
            : $t('dashboardPage.sickLeave.left', { n: left })
        }}
      </span>
    </div>
    <div class="h-1 overflow-hidden rounded-full bg-fig-bg-tertiary">
      <div class="slp-bar h-full rounded-full" :class="`slp-${zone}`" :style="{ width: `${percent}%` }"></div>
    </div>
  </div>
</template>

<style scoped>
  .slp-bar.slp-ok {
    background: var(--fig-icon-green);
  }
  .slp-bar.slp-near {
    background: var(--fig-icon-orange);
  }
  .slp-bar.slp-over {
    background: var(--fig-icon-red);
  }
  .slp-left.slp-ok {
    color: var(--fig-text-tertiary);
  }
  .slp-left.slp-near {
    color: color-mix(in srgb, var(--fig-icon-orange) 75%, #000);
  }
  .slp-left.slp-over {
    color: var(--fig-text-red);
  }
</style>
