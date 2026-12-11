<script setup>
  import VChart from 'vue-echarts'
  import { use } from 'echarts/core'
  import { PieChart } from 'echarts/charts'
  import { TooltipComponent } from 'echarts/components'
  import { CanvasRenderer } from 'echarts/renderers'
  import HeadPie from '@/assets/icons/accDashboard/head-pie.svg'
  import PanelHeader from './PanelHeader.vue'
  import { useAccDashboardStore, useAppStore } from '@/store/modules/index.js'
  import { toMln, ANIM_MS } from '../format.js'
  import { UICountUp } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import Utils from '@/utils/Utils.js'

  use([TooltipComponent, PieChart, CanvasRenderer])

  const store = useAccDashboardStore()
  const appStore = useAppStore()
  const { t } = i18n.global

  // Maketdagi segment tartibi: fondga kiruvchi — ko'k, kiritilmaydigan — yashil,
  // fondga kirmaydigan — sariq.
  const TOKENS = ['--fig-icon-brand', '--fig-icon-green', '--fig-icon-amber']
  const TEXTS = ['text-fig-text-brand', 'text-fig-text-green', 'text-fig-chip-amber-text']

  const tokenColor = (name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim()

  const items = computed(() =>
    store.fundParts.items.map((item, index) => ({
      ...item,
      token: TOKENS[index % TOKENS.length],
      textClass: TEXTS[index % TEXTS.length]
    }))
  )

  const option = computed(() => {
    // `isDark` ga bog'lanamiz — mavzu almashganda segment ranglari yangilanadi.
    appStore.isDark

    return {
      tooltip: {
        // `body` ga ko'chiriladi: aks holda `.main-content` dagi
        // `overflow-x: hidden` tooltipni kontent chegarasida kesadi.
        appendTo: 'body',
        trigger: 'item',
        backgroundColor: tokenColor('--surface-section'),
        borderColor: tokenColor('--surface-line'),
        textStyle: { color: tokenColor('--fig-text-primary'), fontSize: 12 },
        formatter: (params) =>
          `${params.name}<br/>${Utils.formatNumberToMoney(Math.round(params.value / 1_000_000)) || '0'} ${t('content.mln')} (${params.percent}%)`
      },
      series: [
        {
          type: 'pie',
          radius: ['62%', '100%'],
          // Ochilganda halqa 0 dan soat yo'nalishida to'ladi (raqamlar bilan bir xil).
          animationType: 'expansion',
          animationDuration: ANIM_MS,
          animationEasing: 'cubicOut',
          // Hover'da bo'lak kattalashmaydi (halqa canvas chetiga tegib turadi — kattalashsa
          // kesilib qolardi); uning o'rniga qolgan bo'laklar xiralashadi.
          emphasis: { scale: false, focus: 'self' },
          blur: { itemStyle: { opacity: 0.35 } },
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: { show: false },
          labelLine: { show: false },
          itemStyle: {
            borderRadius: 4,
            borderColor: tokenColor('--fig-block-bg'),
            borderWidth: 2
          },
          // Jami 0 bo'lsa — bo'sh kulrang halqa (avval yarmi ko'k, yarmi yashil chizilardi).
          data: store.fundParts.total
            ? items.value.map((item) => ({
                value: item.value,
                name: t(`accDashboard.chart.${item.key}`),
                itemStyle: { color: tokenColor(item.token) }
              }))
            : [{ value: 1, name: '', itemStyle: { color: tokenColor('--fig-bg-disable') } }],
          silent: !store.fundParts.total
        }
      ]
    }
  })
</script>

<template>
  <div class="flex flex-col rounded-2xl bg-fig-block shadow-card px-1 pb-1">
    <PanelHeader
      tint="amber"
      :icon="HeadPie"
      :title="$t('accDashboard.panel.fund')"
      :subtitle="$t('accDashboard.panel.fund_subtitle')"
    />

    <!-- 150px donut, markazida jami summa -->
    <div class="relative mx-auto h-[150px] w-[150px] shrink-0">
      <v-chart autoresize :option="option" class="h-full w-full" />
      <div
        class="pointer-events-none absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
      >
        <p class="text-[20px] leading-6 font-semibold text-fig-text-primary">
          <UICountUp :duration="ANIM_MS" :value="toMln(store.fundParts.total)" />
        </p>
        <p class="text-[12px] leading-4 text-fig-text-tertiary">
          {{ $t('content.mln') }} {{ $t('accDashboard.panel.total_suffix') }}
        </p>
      </div>
    </div>

    <!-- har to'lov turi: nuqta + nom, summa va ulush -->
    <div class="mt-3 flex flex-col gap-1 rounded-xl bg-fig-bg-secondary px-3 py-2">
      <div v-for="item in items" :key="item.key" class="flex items-start gap-2 py-1">
        <span
          class="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
          :style="{ backgroundColor: `var(${item.token})` }"
        ></span>
        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <p class="text-[12px] leading-4 text-fig-text-secondary">
            {{ $t(`accDashboard.chart.${item.key}`) }}
          </p>
          <p class="text-[13px] leading-[18px] font-semibold whitespace-nowrap text-fig-text-primary">
            <UICountUp :duration="ANIM_MS" :value="toMln(item.value)" /> {{ $t('content.mln') }}
          </p>
        </div>
        <p class="shrink-0 text-[13px] leading-[18px] font-semibold" :class="item.textClass">
          <UICountUp :duration="ANIM_MS" :value="Math.round(item.percent)" />%
        </p>
      </div>
    </div>
  </div>
</template>
