<script setup>
  import HeadChart from '@/assets/icons/accDashboard/head-chart-user-square.svg'
  import PanelHeader from './PanelHeader.vue'
  import { useAccDashboardStore } from '@/store/modules/index.js'
  import { toMln, toPercent, monthName, ANIM_MS } from '../format.js'
  import i18n from '@/i18n/index.js'
  import icons from '@/assets/icons'
  import { UICountUp } from '@/components/index.js'

  const store = useAccDashboardStore()

  // Ustunlar ESKI→YANGI (chapdan o'ngga).
  const months = computed(() =>
    store.trendMonths.map((label, i) => ({ label, i, selected: i === store.monthIndex })).reverse()
  )

  // Belgilar KPI kartalaridagi bilan BIR XIL (fond — hamyon, 4-ilova — qog'oz, 5-ilova — fayl);
  // qolganlari shu uslubda (to'liq, yumaloq). Hammasi 16×16 to'rda — bir xil o'lchamda ko'rinadi.
  const ROW_ICONS = {
    fund: icons.figAccWallet,
    outside: icons.figBanknoteOff, // fondga kirmaydigan — kesilgan pul
    deductions: icons.figReceiptMinus, // ushlanmalar — minusli chek
    tax4_income: icons.figAccNotes,
    tax4_tax: icons.figAccNotes,
    tax5_income: icons.figAccFile,
    tax5_tax: icons.figAccFile,
    rate: icons.figPercentCircle // soliq stavkasi — foiz
  }

  // Hover: katak o'z rangida biroz to'qlashadi (yashil / qizil), rangsiz katakda — kulrang.
  const toneVar = (change) =>
    change === null || change === undefined || change === 0
      ? 'var(--fig-text-primary)'
      : `var(${change > 0 ? '--fig-icon-green' : '--fig-icon-red'})`

  // Son qismi (sanaladi) — `%` belgisi shablonda alohida.
  const formatValue = (row, v) => (row.unit === '%' ? Number(v).toFixed(1).replace('.', ',') : toMln(v))

  /**
   * Katak rangi o'zgarish kuchiga qarab: yashil — o'sish, qizil — pasayish.
   * Ushlanmalarda teskari emas — bu buxgalteriya ko'rsatkichi, «yaxshi/yomon» emas, faqat yo'nalish.
   * 10% (stavkada 1 f.p.) va undan ko'p — eng to'q rang.
   */
  const cellStyle = (row, change) => {
    if (!change) return null
    const limit = row.unit === '%' ? 1.5 : 15
    // Silliq shkala: kichik o'zgarishlar ham sezilarli, kattalari yumshoq to'yinadi.
    const k = Math.sqrt(Math.min(Math.abs(change) / limit, 1))
    if (k < 0.05) return null
    const token = change > 0 ? '--fig-icon-green' : '--fig-icon-red'
    return {
      backgroundColor: `color-mix(in srgb, var(${token}) ${Math.round(4 + k * 22)}%, var(--fig-block-bg))`
    }
  }

  // Hover: katak ustidagi oy va qator nomi to'qroq bo'ladi.
  const hover = reactive({ row: null, col: null })

  // Ma'lumot almashganda jadval yumshoq paydo bo'ladi.
  const dataKey = computed(() => `${store.trendMonths.join()}|${store.monthIndex}|${store.monthlyMetrics.length}`)

  const changeText = (row, change) => {
    if (change === null || change === undefined) return ''
    return row.unit === '%'
      ? `${toPercent(change)} ${i18n.global.t('accDashboard.card.pp')}`
      : `${toPercent(change)}%`
  }
</script>

<template>
  <div class="flex flex-col rounded-2xl bg-fig-block shadow-card px-1 pb-1">
    <PanelHeader
      tint="blue"
      :icon="HeadChart"
      :title="$t('accDashboard.panel.heatmap')"
      :subtitle="$t('accDashboard.panel.heatmap_subtitle')"
    />

    <div class="overflow-x-auto rounded-xl bg-fig-bg-secondary p-2">
      <table class="w-full min-w-[760px] border-separate border-spacing-1 text-[12px] leading-4">
        <thead>
          <tr>
            <th class="w-[180px]"></th>
            <th
              v-for="m in months"
              :key="m.label"
              class="px-2 pb-1 text-right font-medium whitespace-nowrap transition-colors duration-200"
              :class="m.selected || hover.col === m.label ? 'text-fig-text-primary' : 'text-fig-text-tertiary'"
            >
              {{ monthName(m.label, false) }}
              <span class="block text-[10px] font-normal text-fig-text-tertiary">
                {{ m.label.slice(0, 4) }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody :key="dataKey" class="heatmap-body" @mouseleave="hover.row = hover.col = null">
          <tr v-for="(row, ri) in store.monthlyMetrics" :key="row.key">
            <td
              class="pr-2 whitespace-nowrap transition-colors duration-200"
              :class="hover.row === row.key ? 'text-fig-text-primary' : 'text-fig-text-secondary'"
            >
              <span class="flex items-center gap-2">
                <span class="flex h-5 w-5 shrink-0 items-center justify-center" :style="{ color: `var(${row.color})` }">
                  <component :is="ROW_ICONS[row.key]" class="h-[18px] w-[18px]" />
                </span>
                {{ $t(`accDashboard.metric.${row.key}`) }}
              </span>
            </td>
            <td
              v-for="(m, ci) in months"
              :key="m.label"
              class="heatmap-cell rounded-lg px-2 py-1.5 text-right whitespace-nowrap tabular-nums"
              :class="[
                row.data[m.i] === null ? 'bg-fig-bg-disable' : 'bg-fig-block',
                m.selected && 'ring-1 ring-fig-br-secondary'
              ]"
              @mouseenter="hover.row = row.key; hover.col = m.label"
              :style="[
                row.data[m.i] === null ? null : cellStyle(row, row.changes[m.i]),
                { '--cell-tone': toneVar(row.changes[m.i]), '--cell-delay': `${ci * 80 + ri * 45}ms` }
              ]"
              :title="changeText(row, row.changes[m.i])"
            >
              <template v-if="row.data[m.i] !== null">
                <span class="font-semibold text-fig-text-primary">
                  <UICountUp :duration="ANIM_MS" :value="formatValue(row, row.data[m.i])" />{{ row.unit === '%' ? '%' : '' }}
                </span>
                <span
                  v-if="row.changes[m.i] !== null"
                  class="block text-[10px]"
                  :class="
                    row.changes[m.i] > 0
                      ? 'text-fig-text-green'
                      : row.changes[m.i] < 0
                        ? 'text-fig-text-red'
                        : 'text-fig-text-tertiary'
                  "
                >
                  {{ changeText(row, row.changes[m.i]) }}
                </span>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
  .heatmap-cell {
    position: relative;
    transition:
      background-color 0.45s ease,
      transform 0.18s ease;
  }
  .heatmap-cell:hover {
    z-index: 1;
    transform: scale(1.06);
  }
  /* hover — faqat shu katak, o'z rangida biroz to'qlashadi (chegara / soya yo'q) */
  .heatmap-cell::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: color-mix(in srgb, var(--cell-tone) 10%, transparent);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
  }
  .heatmap-cell:hover::after {
    opacity: 1;
  }
  /* Ochilganda kataklar chapdan o'ngga (va tepadan pastga) ketma-ket paydo bo'ladi. */
  .heatmap-body .heatmap-cell {
    animation: heatmap-in 0.7s ease var(--cell-delay, 0ms) both;
  }
  @keyframes heatmap-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .heatmap-cell,
    .heatmap-body .heatmap-cell {
      transition: none;
      animation: none;
    }
  }
</style>
