<script setup>
  import VChart from 'vue-echarts'
  import { use } from 'echarts/core'
  import { BarChart, LineChart } from 'echarts/charts'
  import { TooltipComponent, GridComponent, MarkLineComponent } from 'echarts/components'
  import { CanvasRenderer } from 'echarts/renderers'
  import HeadChart from '@/assets/icons/accDashboard/head-chart-user-square.svg'
  import PanelHeader from './PanelHeader.vue'
  import TrendValue from './TrendValue.vue'
  import { useAccDashboardStore, useAppStore } from '@/store/modules/index.js'
  import { toMln, toPercent, monthName, ANIM_MS } from '../format.js'
  import { UICountUp } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import Utils from '@/utils/Utils.js'
  import { AppPaths } from '@/utils/index.js'

  use([TooltipComponent, GridComponent, MarkLineComponent, BarChart, LineChart, CanvasRenderer])

  const store = useAccDashboardStore()
  const appStore = useAppStore()
  const router = useRouter()
  const { t } = i18n.global

  const tokenColor = (name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim()

  const goDetails = () => {
    router.push(Utils.routeAccountantPathMaker(AppPaths.MonthReport))
  }

  // Faqat oylik qatori kelgan ko'rsatkichlar tab bo'ladi.
  const tabs = computed(() => store.trendTotals.filter((item) => item.hasSeries))

  const activeKey = ref('fund')
  const active = computed(
    () => tabs.value.find((item) => item.key === activeKey.value) || tabs.value[0] || null
  )

  // Umumiy soliq stavkasi chizig'i (o'ng o'q, %) — faqat «JSHDS soliqlar» tabida: stavka = soliq ÷ daromad,
  // ish haqi fondi / INPS ustunlari bilan bog'liq emas (avval har tabda chiqardi).
  const rateRow = computed(() => store.monthlyMetrics.find((row) => row.key === 'rate'))
  const showRate = computed(
    () => active.value?.key === 'taxes' && !!rateRow.value?.data.some((v) => v !== null)
  )

  // Grafik ESKI→YANGI (chapdan o'ngga); backend seriyasi YANGI→ESKI.
  // `change` — o'tgan oyga nisbatan %, eng eski oyda yoki bo'sh oyda null.
  const points = computed(() => {
    if (!active.value) return []
    const data = active.value.data
    return store.trendMonths
      .map((label, i) => {
        const value = data[i] ?? null
        const prev = data[i + 1] ?? null
        return {
          label,
          value,
          change: value !== null && prev ? ((value - prev) / prev) * 100 : null,
          rate: rateRow.value?.data[i] ?? null,
          selected: i === store.monthIndex
        }
      })
      .reverse()
  })

  const monthsBetween = (a, b) => {
    const [ya, ma] = String(a).split('-').map(Number)
    const [yb, mb] = String(b).split('-').map(Number)
    return (yb - ya) * 12 + (mb - ma)
  }

  // Davr bo'yicha qisqa xulosa: o'rtacha, eng yuqori / past oy, davrdagi o'sish.
  const stats = computed(() => {
    const filled = points.value.filter((p) => p.value !== null)
    if (filled.length < 2) return null
    const avg = filled.reduce((acc, p) => acc + p.value, 0) / filled.length
    const max = filled.reduce((a, b) => (b.value > a.value ? b : a))
    const min = filled.reduce((a, b) => (b.value < a.value ? b : a))
    const first = filled[0]
    const last = filled[filled.length - 1]
    return {
      avg,
      max,
      min,
      // Birinchi va oxirgi yuklangan oy orasidagi oylar (Aprel → Noyabr = 7), yuklangan oylar soni emas.
      months: monthsBetween(first.label, last.label),
      growth: first.value ? Utils.compareDelta(last.value, first.value) : null
    }
  })

  const rateText = (v) => `${Number(v).toFixed(1).replace('.', ',')}%`

  // Ustun ostidagi yorliq: oy nomi (yanvar / birinchi ustunda yil) + o'zgarish.
  const axisLabel = (label, index) => {
    const p = points.value[index]
    const withYear = index === 0 || String(label).endsWith('-01')
    const name = withYear
      ? `${monthName(label, false)} ${String(label).slice(2, 4)}`
      : monthName(label, false)
    const nameStyle = p?.selected ? 'mSel' : 'm'
    if (!p || p.change === null || Math.abs(p.change) < 0.05) return `{${nameStyle}|${name}}\n{flat| }`
    const arrow = p.change > 0 ? '▲' : '▼'
    return `{${nameStyle}|${name}}\n{${p.change > 0 ? 'up' : 'down'}|${arrow} ${toPercent(Math.abs(p.change)).replace('+', '')}%}`
  }

  const option = computed(() => {
    // `isDark` ga bog'lanamiz — mavzu almashganda ranglar ham yangilanadi.
    appStore.isDark
    if (!active.value) return {}
    const color = tokenColor(active.value.color)
    const muted = tokenColor('--fig-text-tertiary')
    const strong = tokenColor('--fig-text-primary')
    const rateColor = tokenColor('--fig-icon-brand')
    const block = tokenColor('--fig-block-bg')

    // Stavka o'qi kamida ±1 f.p. oraliqda — 0,1 f.p. lik tebranish «keskin sakrash» bo'lib ko'rinmasin.
    const rates = points.value.map((p) => p.rate).filter((v) => v !== null)
    const rateMin = rates.length ? Math.floor(Math.min(...rates) - 1) : 0
    const rateMax = rates.length ? Math.ceil(Math.max(...rates) + 1) : 1

    const gradient = (alpha) => ({
      type: 'linear',
      x: 0,
      y: 0,
      x2: 0,
      y2: 1,
      colorStops: [
        { offset: 0, color },
        { offset: 1, color: `${color}${alpha}` }
      ]
    })

    return {
      // Ochilganda ustunlar 0 dan o'sadi — chapdan o'ngga ketma-ket (raqamlar bilan bir xil).
      animationDuration: ANIM_MS,
      animationEasing: 'cubicOut',
      animationDelay: (idx) => idx * 100,
      animationDurationUpdate: 500,
      grid: { top: 28, left: 8, right: showRate.value ? 8 : 4, bottom: 4, containLabel: true },
      tooltip: {
        // `body` ga ko'chiriladi: aks holda `.main-content` dagi
        // `overflow-x: hidden` tooltipni kontent chegarasida kesadi.
        appendTo: 'body',
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: `${color}14` } },
        backgroundColor: tokenColor('--surface-section'),
        borderColor: tokenColor('--surface-line'),
        padding: [8, 12],
        textStyle: { color: strong, fontSize: 12 },
        formatter: (params) => {
          const p = points.value[params[0]?.dataIndex]
          if (!p) return ''
          const dim = (text) => `<span style="opacity:.65">${text}</span>`
          const lines = [`<b>${monthName(p.label)}</b>`]
          if (p.value === null) {
            lines.push(dim(t('accDashboard.chart.notUploaded')))
          } else {
            lines.push(
              `${dim(t(`accDashboard.trend.${active.value.key}`))}: <b>${toMln(p.value)}</b> ${t('content.mln')}`
            )
            if (p.change !== null) {
              const c = p.change >= 0 ? tokenColor('--fig-text-green') : tokenColor('--fig-text-red')
              lines.push(
                `${dim(t('accDashboard.card.prev_month'))}: <b style="color:${c}">${toPercent(p.change)}%</b>`
              )
            }
          }
          if (showRate.value && p.rate !== null) {
            lines.push(`${dim(t('accDashboard.metric.rate'))}: <b>${rateText(p.rate)}</b>`)
          }
          return lines.join('<br/>')
        }
      },
      xAxis: {
        type: 'category',
        data: points.value.map((p) => p.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          interval: 0,
          formatter: axisLabel,
          rich: {
            m: { color: muted, fontSize: 11, lineHeight: 16 },
            mSel: { color: strong, fontSize: 11, lineHeight: 16, fontWeight: 600 },
            up: { color: tokenColor('--fig-text-green'), fontSize: 10, lineHeight: 14 },
            down: { color: tokenColor('--fig-text-red'), fontSize: 10, lineHeight: 14 },
            flat: { fontSize: 10, lineHeight: 14 }
          }
        }
      },
      yAxis: [
        {
          type: 'value',
          axisLabel: { show: false },
          splitNumber: 4,
          splitLine: { lineStyle: { color: tokenColor('--fig-br-disable'), type: 'dashed' } }
        },
        {
          type: 'value',
          show: showRate.value,
          position: 'right',
          min: rateMin,
          max: rateMax,
          splitLine: { show: false },
          axisLabel: { color: rateColor, fontSize: 10, formatter: (v) => `${v}%` }
        }
      ],
      series: [
        {
          type: 'bar',
          barMaxWidth: 44,
          barMinHeight: 2,
          cursor: 'pointer',
          data: points.value.map((p) => ({
            value: p.value === null ? null : Math.round(p.value / 1_000_000),
            itemStyle: {
              // Tanlangan oy — to'liq gradient + soya, qolganlari xira.
              color: gradient(p.selected ? '99' : '33'),
              opacity: p.selected ? 1 : 0.55,
              borderRadius: [8, 8, 3, 3],
              shadowBlur: p.selected ? 12 : 0,
              shadowColor: `${color}55`,
              shadowOffsetY: 4
            },
            label: {
              show: p.value !== null,
              position: 'top',
              distance: 6,
              fontSize: 11,
              fontWeight: p.selected ? 600 : 400,
              color: p.selected ? strong : muted,
              formatter: () => toMln(p.value)
            }
          })),
          emphasis: { itemStyle: { opacity: 1 } },
          // Davr o'rtachasi — uzuq chiziq
          markLine: stats.value
            ? {
                silent: true,
                symbol: 'none',
                lineStyle: { color: muted, type: [4, 4], width: 1, opacity: 0.8 },
                // Yozuvsiz: o'rtacha qiymat tepadagi statistika qatorida bor, chiziq yonidagi yozuv
                // birinchi ustun raqamining ustiga tushardi.
                label: { show: false },
                data: [{ yAxis: Math.round(stats.value.avg / 1_000_000) }]
              }
            : undefined
        },
        ...(showRate.value
          ? [
              {
                type: 'line',
                yAxisIndex: 1,
                smooth: 0.35,
                symbol: 'circle',
                symbolSize: (v, params) => (points.value[params.dataIndex]?.selected ? 9 : 6),
                connectNulls: false,
                z: 5,
                lineStyle: { width: 2, color: rateColor, shadowBlur: 6, shadowColor: `${rateColor}55` },
                itemStyle: { color: rateColor, borderColor: block, borderWidth: 2 },
                // Yorliq faqat tanlangan oyda (bo'sh yorliq fonli kichik to'rtburchak chizmasin).
                label: {
                  show: false,
                  position: 'top',
                  fontSize: 10,
                  color: rateColor,
                  // Tanlangan ustun ustida o'qiladigan bo'lsin — fon bilan yorliq.
                  backgroundColor: block,
                  padding: [2, 4],
                  borderRadius: 4,
                  formatter: (params) => rateText(params.value)
                },
                data: points.value.map((p) =>
                  p.rate === null ? null : { value: Number(p.rate.toFixed(2)), label: { show: p.selected } }
                )
              }
            ]
          : [])
      ]
    }
  })

  // Ustun bosilsa — o'sha oy tanlanadi (filtrdagi yil / oy o'zgaradi).
  const onChartClick = (params) => {
    const p = points.value[params?.dataIndex]
    if (!p || p.selected) return
    const [y, m] = p.label.split('-').map(Number)
    store.params.year = y
    store.params.month = m
    store._index()
  }

  // Yuklanmagan oylar soni — grafik ostidagi izoh uchun.
  const missingCount = computed(() => points.value.filter((p) => p.value === null).length)
</script>

<template>
  <div class="flex h-full flex-col rounded-2xl bg-fig-block shadow-card px-1 pb-1">
    <PanelHeader
      plain
      tint="indigo"
      :icon="HeadChart"
      :title="$t('accDashboard.panel.dynamics')"
      :action-text="$t('accDashboard.panel.details')"
      @action="goDetails"
    />

    <!-- ko'rsatkich tablari: nom + tanlangan oydagi qiymat + o'tgan oyga farq -->
    <div class="flex flex-wrap gap-1 px-1 pb-2">
      <button
        v-for="item in tabs"
        :key="item.key"
        type="button"
        class="relative flex min-w-[180px] flex-1 cursor-pointer flex-col gap-1 overflow-hidden rounded-xl px-3 py-2 text-left transition-colors"
        :class="active?.key === item.key ? 'bg-fig-bg-secondary' : 'hover:bg-fig-bg-secondary/60'"
        @click="activeKey = item.key"
      >
        <!-- tanlangan tab ostida rangli chiziq -->
        <span
          class="absolute right-3 bottom-0 left-3 h-0.5 rounded-full transition-opacity duration-300"
          :class="active?.key === item.key ? 'opacity-100' : 'opacity-0'"
          :style="{ backgroundColor: `var(${item.color})` }"
        ></span>
        <span class="flex items-center gap-2">
          <span
            class="h-2.5 w-2.5 shrink-0 rounded-full"
            :style="{ backgroundColor: `var(${item.color})` }"
          ></span>
          <span class="min-w-0 flex-1 truncate text-[13px] leading-5 text-fig-text-secondary">
            {{ $t(`accDashboard.trend.${item.key}`) }}
          </span>
        </span>
        <span class="flex items-end justify-between gap-2">
          <span class="whitespace-nowrap">
            <span class="text-[18px] leading-6 font-semibold text-fig-text-primary">
              <UICountUp :duration="ANIM_MS" :value="toMln(item.value)" />
            </span>
            <span class="ml-1 text-[12px] leading-4 text-fig-text-tertiary">
              {{ $t('content.mln') }} {{ $t('content.sum') }}
            </span>
          </span>
          <TrendValue :delta="item.delta" class="mb-1" />
        </span>
      </button>
    </div>

    <div class="flex min-h-[300px] flex-1 flex-col rounded-xl bg-fig-bg-secondary px-2 pt-2 pb-2">
      <!-- davr xulosasi: o'rtacha, eng yuqori / past, davrdagi o'sish + legenda -->
      <div
        v-if="active && stats"
        class="flex flex-wrap items-center gap-x-5 gap-y-1 px-2 pb-1 text-[12px] leading-4 text-fig-text-tertiary"
      >
        <span>
          {{ $t('accDashboard.chart.average') }}:
          <b class="font-semibold text-fig-text-primary"><UICountUp :duration="ANIM_MS" :value="toMln(stats.avg)" /></b>
        </span>
        <span>
          {{ $t('accDashboard.card.maxMonth') }}:
          <b class="font-semibold text-fig-text-primary"><UICountUp :duration="ANIM_MS" :value="toMln(stats.max.value)" /></b>
          · {{ monthName(stats.max.label, false) }}
        </span>
        <span>
          {{ $t('accDashboard.card.minMonth') }}:
          <b class="font-semibold text-fig-text-primary"><UICountUp :duration="ANIM_MS" :value="toMln(stats.min.value)" /></b>
          · {{ monthName(stats.min.label, false) }}
        </span>
        <span v-if="stats.growth" class="flex items-center gap-1">
          {{ $t('accDashboard.chart.growth', { n: stats.months }) }}:
          <TrendValue :delta="stats.growth" />
        </span>

        <span class="ml-auto flex items-center gap-3">
          <span class="flex items-center gap-1.5">
            <span
              class="h-2.5 w-2.5 rounded-[3px]"
              :style="{ backgroundColor: `var(${active.color})` }"
            ></span>
            {{ $t(`accDashboard.trend.${active.key}`) }}
          </span>
          <span
            v-if="showRate"
            class="flex items-center gap-1.5"
            :title="$t('accDashboard.card.taxRateHint')"
          >
            <span class="h-0.5 w-4 rounded-full" :style="{ backgroundColor: 'var(--fig-icon-brand)' }"></span>
            {{ $t('accDashboard.metric.rate') }}
          </span>
        </span>
      </div>

      <v-chart
        v-if="active"
        autoresize
        :option="option"
        class="min-h-[250px] w-full flex-1"
        @click="onChartClick"
      />
      <p
        v-else
        class="flex flex-1 items-center justify-center text-[12px] leading-4 text-fig-text-tertiary"
      >
        {{ $t('accDashboard.chart.noSeries') }}
      </p>

      <p v-if="active" class="px-2 text-[11px] leading-4 text-fig-text-tertiary">
        {{ $t('accDashboard.chart.clickHint') }}
        <template v-if="missingCount">
          · {{ $t('accDashboard.chart.missingMonths', { n: missingCount }) }}
        </template>
      </p>
    </div>
  </div>
</template>
