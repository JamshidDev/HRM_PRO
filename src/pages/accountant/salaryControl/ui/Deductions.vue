<script setup>
  // «Ushlanmalar» tab — hisoblangandan kartagacha oqim (waterfall) +
  // soliqdan tashqari ushlanmalar ulushi eng yuqori 15 xodim (horizontal bar).
  // Manba: store.dashKpi + store.emps. Maket: oylik_nazorat_dashboard_5.html (wf/dsh).
  import { computed } from 'vue'
  import i18n from '@/i18n/index.js'
  import { useSalaryControlStore, useAppStore } from '@/store/modules/index.js'
  import { money, mln, chartTheme, tokenColor, normText } from '../helpers.js'
  import { useTopN } from '../useTopN.js'
  import { useDeferMount } from '../useDeferMount.js'
  import { CHART } from '../explain.js'
  import { DataWaterfall20Regular, ReceiptMoney20Regular } from '@vicons/fluent'
  import Card from './Card.vue'
  import RankList from './RankList.vue'
  import EChart from './EChart.vue'
  import ScSkeleton from './ScSkeleton.vue'

  const { t } = i18n.global
  const store = useSalaryControlStore()
  const appStore = useAppStore()

  // Ro'yxat hajmi (top N) — qat'iy 15 o'rniga sozlanadigan, maksimal chegara (cap) bilan.
  const { topN, topOptions, topLimit } = useTopN(15)
  // Tab almashishda qotishni kamaytirish — og'ir render bir kadr kechiktiriladi.
  const { ready } = useDeferMount()

  // Soliqdan tashqari ushlanmalar: bizning `ded` daromad solig'i (882), INPS (883 —
  // 882 ichida) va kartaga o'tkazma (885) ni ham saqlaydi — ularni CHIQARAMIZ. Qolgani
  // aliment (889), ijro (901), omonat (897), kredit (899), ortiqcha yordam (875) va h.k.
  const TAX_DED = new Set(['882', '883', '885'])
  const otherDedEntries = (ded) =>
    Object.entries(ded || {}).filter(([k, v]) => !TAX_DED.has(k) && Number(v) > 0)
  const nonTaxDed = (e) =>
    otherDedEntries(e.ded).reduce((a, [, v]) => a + (Number(v) || 0), 0)

  // —— Grafik 1: Hisoblangandan kartagacha (waterfall) ——————————————————
  const wfOption = computed(() => {
    appStore.isDark
    const th = chartTheme()
    const tot = Number(store.dashKpi.tot) || 0
    const card = Number(store.dashKpi.card) || 0
    const drop = Math.max(0, tot - card)

    const cats = [
      t('salaryControl.deductions.accrued'),
      t('salaryControl.deductions.deductions'),
      t('salaryControl.deductions.card')
    ]
    // Transparent asos (waterfall ko'rinishi) + ko'rinadigan segment (mln).
    const base = [0, mln(card), 0]
    const val = [mln(tot), mln(drop), mln(card)]
    const raw = [tot, drop, card]
    const colors = [
      tokenColor('--fig-icon-brand'),
      tokenColor('--fig-icon-red'),
      tokenColor('--fig-icon-green')
    ]

    return {
      // top: ustun ustidagi qiymat yorlig'i (position:'top') kesilmasligi uchun joy.
      grid: { top: 32, left: 4, right: 16, bottom: 4, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (ps) => {
          if (!ps || !ps.length) return ''
          const p = ps.find((x) => x.seriesName === 'val') || ps[0]
          const i = p.dataIndex
          const pct = tot ? ((raw[i] / tot) * 100).toFixed(1) : '0.0'
          return `<b>${cats[i]}</b><br/>${money(raw[i])} so‘m (${pct}%)`
        }
      },
      xAxis: {
        type: 'category',
        data: cats,
        axisLabel: { color: th.textStrong, fontSize: 11 },
        axisLine: { lineStyle: { color: th.line } }
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: th.text, formatter: (v) => v.toFixed(0) },
        splitLine: { lineStyle: { color: th.line, type: 'dashed' } }
      },
      series: [
        {
          name: 'base',
          type: 'bar',
          stack: 'wf',
          data: base,
          itemStyle: { color: 'transparent' },
          emphasis: { itemStyle: { color: 'transparent' } },
          tooltip: { show: false },
          silent: true,
          barMaxWidth: 36
        },
        {
          name: 'val',
          type: 'bar',
          stack: 'wf',
          data: val.map((v, i) => ({ value: v, itemStyle: { color: colors[i], borderRadius: [4, 4, 0, 0] } })),
          barMaxWidth: 36,
          label: {
            show: true,
            position: 'top',
            color: th.textStrong,
            fontSize: 11,
            formatter: (p) => p.value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })
          }
        }
      ]
    }
  })

  // —— Grafik 2: Ushlanmalar ulushi — eng yuqori 15 xodim ————————————————
  const NM = {
    889: 'Aliment',
    901: 'Ijro hujjati',
    897: 'Omonat',
    899: 'Kredit',
    875: 'Ortiqcha moddiy yordam'
  }

  // DAS-21161: gorizontal ECharts bar o'rniga RankList (to'liq F.I.O., ulush o'ngda, 100% = to'liq bar).
  const dshItems = computed(() => {
    const list = (store.emps || [])
      .map((e) => {
        const o = nonTaxDed(e)
        const tot = Number(e.tot) || 0
        return { fio: e.fio || '', o, tot, ded: e.ded || {}, r: tot ? o / tot : 0 }
      })
      .filter((e) => e.o > 0)
      .sort((a, b) => b.r - a.r)
      .slice(0, topLimit.value)

    return list.map((it, i) => {
      const pct = (it.r * 100).toFixed(1).replace('.', ',') + '%'
      return {
        key: i,
        label: normText(it.fio),
        value: it.r * 100,
        text: pct,
        color: 'var(--fig-icon-amber)',
        tip: {
          title: normText(it.fio),
          lines: [
            [t('salaryControl.deductions.share'), pct],
            ...otherDedEntries(it.ded).map(([k, v]) => [NM[k] || k, money(v)]),
            [t('salaryControl.deductions.accrued'), money(it.tot)]
          ]
        }
      }
    })
  })
</script>

<template>
  <ScSkeleton v-if="store.dashboardLoading || !ready" variant="chart2" chart-height="420px" />

  <template v-else>
    <div class="sc-grid2">
      <Card :title="$t('salaryControl.deductions.wf')" :sub="$t('salaryControl.deductions.wfSub')" :info="CHART.wf.sub" :icon="DataWaterfall20Regular">
        <template #head>
          <div class="sc-legend">
            <span><i class="sw" :style="{ background: 'var(--fig-icon-brand)' }"></i>{{ $t('salaryControl.deductions.accrued') }}</span>
            <span><i class="sw" :style="{ background: 'var(--fig-icon-red)' }"></i>{{ $t('salaryControl.deductions.deductions') }}</span>
            <span><i class="sw" :style="{ background: 'var(--fig-icon-green)' }"></i>{{ $t('salaryControl.deductions.card') }}</span>
          </div>
        </template>
        <EChart :option="wfOption" height="420px" />
      </Card>
      <Card :title="$t('salaryControl.deductions.share')" :sub="$t('salaryControl.deductions.shareSub')" :info="CHART.dsh.sub" :icon="ReceiptMoney20Regular">
        <template #head>
          <div class="sc-topsel">
            <span class="sc-topsel-label">{{ $t('salaryControl.who.show') }}</span>
            <n-select v-model:value="topN" size="small" :options="topOptions" class="sc-topsel-select" />
          </div>
        </template>
        <!-- Per-xodim ro'yxat — derive tugaguncha skeleton (waterfall agregat darhol ko'rinadi). -->
        <ScSkeleton v-if="store.deriveLoading" variant="chart" chart-height="360px" />
        <RankList v-else :items="dshItems" :max="100" />
      </Card>
    </div>
  </template>
</template>

<style scoped>
  .sc-grid2 {
    display: grid;
    /* DAS-16735: kontentga qarab stack (MacBook kabi tor kontent xavfsiz). */
    grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
    gap: 16px;
  }
  .sc-topsel {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sc-topsel-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--fig-text-secondary, #6b7280);
  }
  .sc-topsel-select {
    width: 96px;
  }
  .sc-legend {
    display: flex;
    gap: 14px;
    font-size: 12px;
    color: var(--fig-text-secondary);
    flex-wrap: wrap;
  }
  .sc-legend span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sw {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    display: inline-block;
  }
</style>
