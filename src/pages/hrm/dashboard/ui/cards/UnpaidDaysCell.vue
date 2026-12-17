<script setup>
  // Kunlar / limit + progress bar (DAS-21175): kartadagi qatorda ham, «Ko'rish» jadvalida ham bir xil.
  // Limitdan oshgani rangdan tashqari «+N» belgisi bilan ham ko'rinadi (har ekranda).
  import { unpaidOverBy, unpaidPercent, unpaidZone } from './unpaidLeave.js'

  const props = defineProps({
    days: { type: Number, default: 0 },
    limit: { type: Number, default: 90 }
  })

  const zone = computed(() => unpaidZone(props.days, props.limit))
  const percent = computed(() => unpaidPercent(props.days, props.limit))
  const overBy = computed(() => unpaidOverBy(props.days, props.limit))
</script>

<template>
  <!-- Tor joyda (karta 1024px da) «/ 90» yashiriladi: raqam, «+N» va bar qoladi. -->
  <div class="@container flex w-full flex-col gap-1.5">
    <div class="flex items-center justify-end gap-1.5 whitespace-nowrap">
      <span v-if="overBy" class="ud-badge rounded-full px-1.5 text-[11px] leading-[18px] font-semibold">
        +{{ overBy }}
      </span>
      <span class="tabular-nums">
        <span class="ud-num text-[15px] leading-5 font-bold" :class="`ud-${zone}`">{{ days }}</span>
        <span class="hidden text-[12px] text-fig-text-tertiary @[120px]:inline"> / {{ limit }}</span>
      </span>
    </div>
    <div class="h-1.5 overflow-hidden rounded-full bg-fig-bg-tertiary">
      <div class="ud-bar h-full rounded-full" :class="`ud-${zone}`" :style="{ width: `${percent}%` }"></div>
    </div>
  </div>
</template>

<style scoped>
  .ud-bar.ud-ok {
    background: var(--fig-icon-green);
  }
  .ud-bar.ud-near {
    background: var(--fig-icon-orange);
  }
  .ud-bar.ud-over {
    background: var(--fig-icon-red);
  }
  .ud-num.ud-ok {
    color: var(--fig-text-green);
  }
  .ud-num.ud-near {
    color: var(--fig-chip-amber-text);
  }
  .ud-num.ud-over {
    color: var(--fig-text-red);
  }
  .ud-badge {
    background: var(--fig-red-100);
    color: var(--fig-text-red);
  }
</style>
