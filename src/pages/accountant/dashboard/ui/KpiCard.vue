<script setup>
  import icons from '@/assets/icons'
  import MarkWallet from '@/assets/icons/accDashboard/wm-wallet.svg'
  import MarkNotes from '@/assets/icons/accDashboard/wm-notes.svg'
  import MarkFile from '@/assets/icons/accDashboard/wm-file.svg'
  import MarkBank from '@/assets/icons/accDashboard/wm-bank.svg'
  import TrendValue from './TrendValue.vue'
  import KpiSparkline from './KpiSparkline.vue'
  import { UICountUp } from '@/components/index.js'
  import { toMln, toPercent, ANIM_MS } from '../format.js'
  import i18n from '@/i18n/index.js'

  const props = defineProps({
    // `accDashboardStore.kpiCards` elementi
    data: {
      type: Object,
      required: true
    }
  })

  // Maketdagi to'rtta karta: chip foni, 20px ikonka va o'ng yuqoridagi 64px suv belgisi.
  const VARIANTS = {
    salary_fund: { tint: 'bg-fig-blue-100', icon: icons.figAccWallet, mark: MarkWallet, color: '--fig-icon-brand' },
    tax_four: { tint: 'bg-fig-amber-100', icon: icons.figAccNotes, mark: MarkNotes, color: '--fig-icon-amber' },
    tax_five: { tint: 'bg-fig-indigo-100', icon: icons.figAccFile, mark: MarkFile, color: '--fig-icon-indigo' },
    pension: { tint: 'bg-fig-green-100', icon: icons.figAccBank, mark: MarkBank, color: '--fig-icon-green' }
  }

  const variant = computed(() => VARIANTS[props.data.variant] || VARIANTS.salary_fund)

  // Qo'shimcha qatorda maketdagi qisqa nom turadi, tarjimasi bo'lmasa to'liq nomga tushamiz.
  const extraLabel = computed(() => {
    const key = props.data.extraKey
    if (!key) return null
    const short = `accDashboard.short.${key}`
    return i18n.global.te(short) ? short : `accDashboard.chart.${key}`
  })

  // Samarali stavka: `11,9%`, farqi foiz punktda `+0,3 f.p.`
  const rateText = computed(() =>
    props.data.rate ? Math.abs(props.data.rate.value).toFixed(1).replace('.', ',') : null
  )
  const rateDiffText = computed(() => {
    const diff = props.data.rate?.diff
    if (diff === null || diff === undefined || Math.abs(diff) < 0.05) return null
    return `${toPercent(diff)} ${i18n.global.t('accDashboard.card.pp')}`
  })
</script>

<template>
  <div
    class="relative flex h-full flex-col gap-2 overflow-hidden rounded-2xl bg-fig-block shadow-card px-1 pt-1.5 pb-1"
  >
    <!-- o'ng yuqoridagi xira suv belgisi: 64px ramka, ikonka o'z o'lchamida markazda -->
    <span
      aria-hidden="true"
      class="pointer-events-none absolute top-3 right-3 flex h-16 w-16 items-center justify-center select-none"
    >
      <component :is="variant.mark" />
    </span>

    <div class="relative flex items-center gap-2 px-2">
      <span class="shrink-0 rounded-full p-1" :class="variant.tint">
        <span class="flex h-5 w-5 items-center justify-center" :style="{ color: `var(${variant.color})` }">
          <component :is="variant.icon" class="h-5 w-5" />
        </span>
      </span>
      <p class="truncate text-[14px] leading-[18px] font-medium text-fig-text-tertiary">
        {{ $t(data.titleKey) }}
      </p>
    </div>

    <p class="relative px-2 whitespace-nowrap">
      <span class="text-[20px] leading-[26px] font-semibold text-fig-text-primary">
        <UICountUp :duration="ANIM_MS" :value="toMln(data.value)" />
      </span>
      <span class="text-[12px] leading-4 text-fig-text-tertiary">
        {{ $t('content.mln') }} {{ $t('content.sum') }}
      </span>
    </p>

    <!-- `mt-auto` — qo'shni karta balandroq bo'lsa ham panel pastda qoladi -->
    <div class="mt-auto flex flex-col gap-1.5 rounded-xl bg-fig-bg-secondary px-3 py-1.5">
      <div class="flex items-start justify-between gap-2">
        <p class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary">
          {{ $t('accDashboard.card.prev_month') }}
        </p>
        <TrendValue :delta="data.delta" />
      </div>

      <!-- tanlangan oy — qolgan oylar o'rtachasiga nisbatan -->
      <div v-if="data.average" class="flex items-start justify-between gap-2">
        <p class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary">
          {{ $t('accDashboard.card.vsAverage', { n: data.average.n }) }}
        </p>
        <TrendValue :delta="data.average.delta" />
      </div>

      <!-- soliq kartalari: samarali stavka = davr solig'i ÷ davr daromadi -->
      <div v-if="rateText" class="flex items-start justify-between gap-2">
        <p
          class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary"
          :title="$t('accDashboard.card.taxRateHint')"
        >
          {{ $t('accDashboard.card.taxRate') }}
        </p>
        <p class="shrink-0 text-right text-[12px] leading-4 whitespace-nowrap">
          <span v-if="rateDiffText" class="mr-1 text-fig-text-tertiary">{{ rateDiffText }}</span>
          <span class="font-semibold text-fig-text-primary"><UICountUp :duration="ANIM_MS" :value="rateText" />%</span>
        </p>
      </div>

      <!-- 8 oylik grafik — panel ichida, to'liq kenglikda (hover — eng yuqori / eng past oy) -->
      <KpiSparkline v-if="data.spark" fluid :height="32" :spark="data.spark" :color="variant.color" class="py-0.5" />

      <template v-if="extraLabel">
        <span class="h-px w-full rounded-full bg-fig-br-disable"></span>
        <div class="flex items-start justify-between gap-2">
          <p class="min-w-0 flex-1 text-[12px] leading-4 text-fig-text-tertiary line-clamp-2">
            {{ $t(extraLabel) }}
          </p>
          <p
            class="shrink-0 text-right text-[12px] leading-4 font-semibold whitespace-nowrap text-fig-text-primary"
          >
            <UICountUp :duration="ANIM_MS" :value="toMln(data.extraValue)" /> {{ $t('content.mln') }}
          </p>
        </div>
      </template>
    </div>
  </div>
</template>
