<script setup>
  // Oylik nazorati KPI kartasi — «Umumiy», «Mezonlar», «To'lov turlari» tablarida BIR xil
  // ko'rinish (DAS-21161). Ko'rinish = accountant dashboard `KpiCard.vue`: ikonka + nom,
  // katta raqam + kichik birlik, pastda kulrang panel (qatorlar). `delta` berilsa panelning
  // birinchi qatori «O'tgan oyga ▲ %» (dashboard TrendValue).
  import TrendValue from '@/pages/accountant/dashboard/ui/TrendValue.vue'
  import InfoHint from './InfoHint.vue'

  defineProps({
    label: { type: String, default: '' },
    info: { type: String, default: '' },
    // blue | indigo | green | amber | red | orange | muted
    tint: { type: String, default: 'blue' },
    icon: { type: [Object, Function], default: null },
    num: { type: String, default: '' },
    unit: { type: String, default: '' },
    // [[nom, qiymat], …]
    rows: { type: Array, default: null },
    // `Utils.compareDelta` natijasi yoki null
    delta: { type: Object, default: null }
  })

  // Dashboard kartasidagi kabi: chip foni va ikonka rangi.
  const VARIANTS = {
    blue: { tint: 'bg-fig-blue-100', color: '--fig-icon-brand' },
    indigo: { tint: 'bg-fig-indigo-100', color: '--fig-icon-indigo' },
    green: { tint: 'bg-fig-green-100', color: '--fig-icon-green' },
    amber: { tint: 'bg-fig-amber-100', color: '--fig-icon-amber' },
    red: { tint: 'bg-fig-red-100', color: '--fig-icon-red' },
    orange: { tint: 'bg-fig-orange-100', color: '--fig-icon-orange' },
    // 0 bo'lgan holat — rang bermaymiz (diqqat tortmasin)
    muted: { tint: 'bg-fig-bg-tertiary', color: '--fig-text-tertiary' }
  }
</script>

<template>
  <div class="relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl bg-fig-block shadow-card px-1 pt-1.5 pb-1">
    <!-- o'ng yuqoridagi xira suv belgisi (dashboard: rangli, pastga so'nadi) -->
    <span
      v-if="icon"
      aria-hidden="true"
      class="kpi-mark pointer-events-none absolute top-2 right-2 flex h-20 w-20 items-center justify-center select-none"
      :style="{ color: `var(${VARIANTS[tint]?.color || VARIANTS.blue.color})` }"
    >
      <component :is="icon" class="h-[60px] w-[60px]" />
    </span>

    <div class="relative flex items-center gap-2 px-2">
      <span v-if="icon" class="shrink-0 rounded-full p-1" :class="(VARIANTS[tint] || VARIANTS.blue).tint">
        <span
          class="flex h-5 w-5 items-center justify-center"
          :style="{ color: `var(${(VARIANTS[tint] || VARIANTS.blue).color})` }"
        >
          <component :is="icon" class="h-5 w-5" />
        </span>
      </span>
      <p class="truncate text-[14px] leading-[18px] font-medium text-fig-text-tertiary">{{ label }}</p>
      <InfoHint v-if="info" :text="info" class="shrink-0" />
    </div>

    <p class="relative px-2 whitespace-nowrap">
      <span class="text-[20px] leading-[26px] font-semibold text-fig-text-primary tabular-nums">{{ num }}</span>
      <span v-if="unit" class="ml-1 text-[12px] leading-4 text-fig-text-tertiary">{{ unit }}</span>
    </p>

    <!-- `mt-auto`: qo'shni karta balandroq bo'lsa ham panel pastda qoladi -->
    <div v-if="rows?.length || delta" class="mt-auto flex flex-col gap-1.5 rounded-xl bg-fig-bg-secondary px-3 py-1.5">
      <div v-if="delta" class="flex items-start justify-between gap-2">
        <p class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary">{{ $t('accDashboard.card.prev_month') }}</p>
        <TrendValue :delta="delta" />
      </div>
      <div v-for="(r, i) in rows || []" :key="i" class="flex items-start justify-between gap-2">
        <p class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary">{{ r[0] }}</p>
        <p class="shrink-0 text-right text-[12px] leading-4 font-semibold whitespace-nowrap text-fig-text-primary">
          {{ r[1] }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
  /* Suv belgisi: dashboard'dagi kabi tepada 16% rang, pastga qarab butunlay yo'qoladi. */
  .kpi-mark {
    opacity: 0.16;
    mask-image: linear-gradient(to bottom, #000 0%, transparent 100%);
  }
</style>
