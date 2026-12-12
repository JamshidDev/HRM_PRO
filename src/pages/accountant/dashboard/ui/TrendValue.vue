<script setup>
  import TriangleRed from '@/assets/icons/accDashboard/triangle-red.svg'
  import TriangleGreen from '@/assets/icons/accDashboard/triangle-green.svg'
  import { toPercent, ANIM_MS } from '../format.js'
  import { UICountUp } from '@/components/index.js'

  const props = defineProps({
    // `Utils.compareDelta` natijasi: {diff, percent, dir} yoki null
    delta: {
      type: Object,
      default: null
    }
  })

  // Maketdagi uchburchak yuqoriga qaragan holda eksport qilingan — pasayishda
  // qizil nusxasi 180° buriladi.
  // Ekranda «0,0%» ko'rinadigan juda kichik o'zgarish — rangsiz, uchburchaksiz.
  const dir = computed(() =>
    Math.round(Number(props.delta?.percent || 0) * 10) ? props.delta.dir : 'flat'
  )

  const hasPercent = computed(
    () => props.delta && props.delta.percent !== null && props.delta.percent !== undefined
  )

  // `+8,9` → ishora «+» va son «8,9» alohida: son 0 dan sanaladi (UICountUp ishorani o'qimaydi).
  const signText = computed(() => {
    const text = toPercent(props.delta?.percent)
    return /^[+-]/.test(text) ? text[0] : ''
  })
  const numberText = computed(() => toPercent(props.delta?.percent).replace(/^[+-]/, ''))

  const colorClass = computed(
    () =>
      ({
        up: 'text-fig-text-green',
        down: 'text-fig-text-red'
      })[dir.value] || 'text-fig-text-tertiary'
  )
</script>

<template>
  <div v-if="hasPercent" class="flex shrink-0 items-center gap-1">
    <span
      v-if="dir !== 'flat'"
      class="flex h-3 w-3 items-center justify-center"
      :class="dir === 'down' && 'rotate-180'"
    >
      <component :is="dir === 'up' ? TriangleGreen : TriangleRed" />
    </span>
    <p class="whitespace-nowrap text-right text-[12px] leading-4 font-semibold" :class="colorClass">
      {{ signText }}<UICountUp :duration="ANIM_MS" :value="numberText" />%
    </p>
  </div>
  <p v-else-if="delta?.noData" class="shrink-0 text-right text-[12px] leading-4 text-fig-text-tertiary">
    {{ $t('accDashboard.card.noData') }}
  </p>
  <!-- solishtirib bo'lmaydi (oldingi oy yo'q) — bo'sh qoladi, «—» qo'yilmaydi -->
</template>
