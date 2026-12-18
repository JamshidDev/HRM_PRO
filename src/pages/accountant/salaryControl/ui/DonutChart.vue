<script setup>
  // Bo'laklar orasida bo'shliqli halqa (donut) + yon legenda (DAS-21161, BI uslubi).
  // SVG — ECharts emas: rang to'g'ridan CSS token (`var(--…)`), mavzu almashganda o'zi
  // yangilanadi. Halqa bo'lagi yoki legenda qatori ustiga kelinsa — o'sha bo'lak ajralib
  // turadi, qolganlari xiralashadi (ikkala tomon bir-biriga bog'langan).
  import { ref, computed } from 'vue'

  const props = defineProps({
    // [{ key, label, value, color: 'var(--…)', text, pct }]
    items: { type: Array, default: () => [] },
    // Markazdagi katta raqam va uning ostidagi kichik yozuv
    total: { type: String, default: '' },
    totalLabel: { type: String, default: '' },
    size: { type: Number, default: 168 }
  })

  const R = 42 // viewBox 100×100 ichidagi radius
  const W = 12 // halqa qalinligi
  const C = 2 * Math.PI * R
  const GAP = 1.6 // bo'laklar orasidagi bo'shliq (aylana uzunligi birligida)

  const active = ref(null)

  const arcs = computed(() => {
    const sum = props.items.reduce((a, it) => a + (it.value > 0 ? it.value : 0), 0)
    if (!sum) return []
    const many = props.items.filter((it) => it.value > 0).length > 1
    let offset = 0
    return props.items
      .filter((it) => it.value > 0)
      .map((it) => {
        const len = (it.value / sum) * C
        // Juda kichik bo'lak ham ko'rinsin (kamida 0,6), bitta bo'lak bo'lsa bo'shliqsiz.
        const dash = many ? Math.max(len - GAP, 0.6) : len
        const arc = { key: it.key, color: it.color, dash, offset }
        offset += len
        return arc
      })
  })
</script>

<template>
  <div class="dn">
    <div class="dn-ring" :style="{ width: `${size}px`, height: `${size}px` }">
      <svg viewBox="0 0 100 100" class="dn-svg" role="img" :aria-label="totalLabel">
        <circle cx="50" cy="50" :r="R" fill="none" class="dn-track" :stroke-width="W" />
        <circle
          v-for="a in arcs"
          :key="a.key"
          cx="50"
          cy="50"
          :r="R"
          fill="none"
          class="dn-arc"
          :class="{ 'is-dim': active && active !== a.key, 'is-on': active === a.key }"
          :stroke="a.color"
          :stroke-width="W"
          :stroke-dasharray="`${a.dash} ${C}`"
          :stroke-dashoffset="-a.offset"
          @mouseenter="active = a.key"
          @mouseleave="active = null"
        />
      </svg>
      <div class="dn-center">
        <b class="dn-total">{{ total }}</b>
        <span class="dn-total-label">{{ totalLabel }}</span>
      </div>
    </div>

    <ul class="dn-legend">
      <li
        v-for="it in items"
        :key="it.key"
        class="dn-row"
        :class="{ 'is-dim': active && active !== it.key, 'is-on': active === it.key }"
        @mouseenter="active = it.key"
        @mouseleave="active = null"
      >
        <i class="dn-stick" :style="{ background: it.color }"></i>
        <span class="dn-name">{{ it.label }}</span>
        <span class="dn-pct">{{ it.pct }}</span>
        <span class="dn-val">{{ it.text }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
  .dn {
    display: flex;
    align-items: center;
    gap: 28px;
    flex-wrap: wrap;
  }
  .dn-ring {
    position: relative;
    flex-shrink: 0;
  }
  .dn-svg {
    width: 100%;
    height: 100%;
    /* 12 soat yo'nalishidan boshlanadi */
    transform: rotate(-90deg);
    overflow: visible;
  }
  .dn-track {
    stroke: var(--fig-bg-tertiary);
  }
  .dn-arc {
    cursor: pointer;
    transition:
      opacity 0.2s,
      stroke-width 0.2s;
    animation: dn-grow 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .dn-arc.is-dim {
    opacity: 0.3;
  }
  .dn-arc.is-on {
    stroke-width: 15;
  }
  @keyframes dn-grow {
    from {
      opacity: 0;
    }
  }
  .dn-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    pointer-events: none;
  }
  .dn-total {
    font-size: 20px;
    line-height: 24px;
    font-weight: 600;
    color: var(--fig-text-primary);
    font-variant-numeric: tabular-nums;
  }
  .dn-total-label {
    font-size: 12px;
    line-height: 16px;
    color: var(--fig-text-tertiary);
  }
  .dn-legend {
    flex: 1 1 260px;
    min-width: 0;
    /* keng kartada nom va foiz bir-biridan uzoqlashib ketmasin */
    max-width: 520px;
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .dn-row {
    display: grid;
    grid-template-columns: 4px minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 10px;
    padding: 6px 8px;
    border-radius: 8px;
    cursor: default;
    transition:
      opacity 0.2s,
      background 0.2s;
  }
  .dn-row.is-on {
    background: var(--fig-bg-tertiary);
  }
  .dn-row.is-dim {
    opacity: 0.45;
  }
  .dn-stick {
    width: 4px;
    height: 18px;
    border-radius: 2px;
  }
  .dn-name {
    font-size: 13px;
    color: var(--fig-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dn-pct {
    font-size: 12px;
    color: var(--fig-text-tertiary);
    font-variant-numeric: tabular-nums;
  }
  .dn-val {
    min-width: 72px;
    text-align: right;
    font-size: 13px;
    font-weight: 600;
    color: var(--fig-text-primary);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .dn-arc {
      animation: none;
    }
  }
</style>
