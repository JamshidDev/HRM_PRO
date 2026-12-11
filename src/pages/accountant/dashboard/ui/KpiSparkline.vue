<script setup>
  import { toMln, monthName as monthLabel } from '../format.js'
  import i18n from '@/i18n/index.js'
  import { useElementSize } from '@vueuse/core'

  const props = defineProps({
    // `accDashboardStore` → `sparkOf` natijasi: {points, max, min}
    spark: {
      type: Object,
      required: true
    },
    // Chiziq rangi — CSS o'zgaruvchi nomi (`--fig-icon-brand`)
    color: {
      type: String,
      default: '--fig-icon-brand'
    },
    width: { type: Number, default: 96 },
    // `fluid` — kenglik ota blokka teng (karta pastidagi keng grafik)
    fluid: { type: Boolean, default: false },
    height: { type: Number, default: 36 },
    // `mln` — summa, `%` — stavka
    unit: { type: String, default: 'mln' }
  })

  const box = ref(null)
  const { width: boxWidth } = useElementSize(box)
  const W = computed(() => (props.fluid ? Math.max(Math.round(boxWidth.value), 40) : props.width))
  const H = computed(() => props.height)
  const PAD = 3

  const fmt = (v) =>
    props.unit === '%'
      ? `${Number(v).toFixed(1).replace('.', ',')}%`
      : `${toMln(v)} ${i18n.global.t('content.mln')}`

  // Nuqtalar koordinatasi; yuklanmagan oy — uzilish (chiziq bo'laklarga bo'linadi).
  const geometry = computed(() => {
    const points = props.spark.points
    const values = points.filter((p) => p.value !== null).map((p) => p.value)
    const max = Math.max(...values)
    const min = Math.min(...values)
    const span = max - min || 1
    const step = points.length > 1 ? (W.value - PAD * 2) / (points.length - 1) : 0

    const coords = points.map((p, i) => ({
      ...p,
      x: PAD + i * step,
      y: p.value === null ? null : PAD + (1 - (p.value - min) / span) * (H.value - PAD * 2)
    }))

    const segments = []
    let current = []
    coords.forEach((c) => {
      if (c.y === null) {
        if (current.length) segments.push(current)
        current = []
      } else current.push(c)
    })
    if (current.length) segments.push(current)

    // Yuklanmagan oy(lar) — qo'shni bo'laklar uzuq-uzuq chiziq bilan ulanadi.
    const bridges = segments.slice(1).map((seg, i) => {
      const a = segments[i][segments[i].length - 1]
      const b = seg[0]
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
    })

    return {
      bridges,
      lines: segments.map((seg) => seg.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')),
      // Soya bitta butun maydon: yuklanmagan oy ustida ham uzilmaydi (faqat chiziq uzuq).
      areas: (() => {
        const filled = segments.flat()
        if (filled.length < 2) return []
        const last = filled[filled.length - 1]
        return [
          `M${filled[0].x.toFixed(1)},${H.value} ` +
            filled.map((c) => `L${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
            ` L${last.x.toFixed(1)},${H.value} Z`
        ]
      })(),
      dots: segments.filter((seg) => seg.length === 1).map((seg) => seg[0]),
      selected: coords.find((c) => c.selected && c.y !== null) || null
    }
  })

  const stroke = computed(() => `var(${props.color})`)
</script>

<template>
  <n-tooltip placement="bottom-end" :show-arrow="false">
    <template #trigger>
      <div ref="box" :class="fluid ? 'w-full' : 'shrink-0'">
        <svg
          :viewBox="`0 0 ${W} ${H}`"
          :width="W"
          :height="H"
          class="block shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <path
            v-for="(d, i) in geometry.areas"
            :key="`a${i}`"
            :d="d"
            :fill="stroke"
            opacity="0.1"
            class="spark-fade"
          />
          <line
            v-for="(b, i) in geometry.bridges"
            :key="`b${i}`"
            v-bind="b"
            :stroke="stroke"
            stroke-width="1.25"
            stroke-dasharray="2 3"
            stroke-linecap="round"
            opacity="0.6"
            class="spark-fade"
          />
          <polyline
            v-for="(line, i) in geometry.lines"
            :key="`l${i}`"
            :points="line"
            pathLength="1"
            class="spark-draw"
            fill="none"
            :stroke="stroke"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <circle
            v-for="(c, i) in geometry.dots"
            :key="`d${i}`"
            :cx="c.x"
            :cy="c.y"
            r="1.5"
            :fill="stroke"
            class="spark-fade"
          />
          <circle
            v-if="geometry.selected"
            :cx="geometry.selected.x"
            :cy="geometry.selected.y"
            r="3"
            :fill="stroke"
            stroke="var(--fig-block-bg)"
            stroke-width="1.5"
            class="spark-dot"
          />
        </svg>
      </div>
    </template>

    <div class="flex flex-col gap-1 text-[12px] leading-4">
      <p class="font-semibold">
        {{ $t('accDashboard.card.trendTitle', { n: spark.points.length }) }}
      </p>
      <p class="flex justify-between gap-4">
        <span class="opacity-70">{{ $t('accDashboard.card.maxMonth') }} · {{ monthLabel(spark.max.label) }}</span>
        <span class="font-semibold">{{ fmt(spark.max.value) }}</span>
      </p>
      <p class="flex justify-between gap-4">
        <span class="opacity-70">{{ $t('accDashboard.card.minMonth') }} · {{ monthLabel(spark.min.label) }}</span>
        <span class="font-semibold">{{ fmt(spark.min.value) }}</span>
      </p>
    </div>
  </n-tooltip>
</template>

<style scoped>
  /* Ochilganda: chiziq chapdan o'ngga chiziladi (1,6 s = ANIM_MS), soya / nuqtalar uning ortidan paydo bo'ladi. */
  .spark-draw {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    animation: spark-draw 1.6s cubic-bezier(0.33, 1, 0.68, 1) forwards;
  }
  .spark-fade {
    animation: spark-fade 0.8s ease 0.8s both;
  }
  .spark-dot {
    transform-box: fill-box;
    transform-origin: center;
    animation: spark-dot 0.5s ease-out 1.4s both;
  }
  @keyframes spark-draw {
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes spark-fade {
    from {
      opacity: 0;
    }
  }
  @keyframes spark-dot {
    from {
      opacity: 0;
      transform: scale(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spark-draw,
    .spark-fade,
    .spark-dot {
      animation: none;
      stroke-dashoffset: 0;
    }
  }
</style>
