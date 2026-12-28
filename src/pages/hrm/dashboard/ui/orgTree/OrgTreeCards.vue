<script setup>
  // Kartalar: tanlangan tuzilma markazda, tepasida ikkita otasi, pastida ichidagilari.
  // Karta bosilsa o'zi markazga suriladi, bolalari undan chiqib keladi.
  import icons from '@/assets/icons'
  import OrgTreeStats from './OrgTreeStats.vue'
  import { ancestors } from './treeData.js'

  const props = defineProps({
    tree: { type: Object, required: true },
    current: { type: Object, required: true }
  })
  const emits = defineEmits(['pick'])

  const MOVE = { duration: 520, easing: 'cubic-bezier(.3,.8,.3,1)' }
  const ICON = { root: icons.Organizations, branch: icons.Organizations, org: icons.figBuilding, dept: icons.figSitemap }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  const scroller = ref(null)
  const stage = ref(null)
  const width = ref(0)
  const byId = computed(() => new Map(props.tree.all.map((n) => [n.id, n])))

  const view = computed(() => {
    const W = width.value
    const f = props.current
    const cards = []
    let wires = ''
    if (!W) return { cards, wires, height: 0, note: null }
    const thin = W < 720
    const mainW = Math.min(640, W)
    const cx = W / 2
    let y = 2
    ancestors(f).slice(-2).forEach((n) => {
      const w = Math.min(320, W)
      cards.push({ n, role: 'up', x: cx - w / 2, y, w, h: 40 })
      wires += `M${cx} ${y + 40}V${y + 64}`
      y += 64
    })
    const mainH = thin ? 124 : 108
    cards.push({ n: f, role: 'main', x: cx - mainW / 2, y, w: mainW, h: mainH })
    y += mainH

    // Ichida hech narsa bo'lmasa — shu darajadagi qo'shnilari ko'rsatiladi.
    const real = f.ch.length > 0
    const kids = real ? f.ch : (f.p?.ch || []).filter((c) => c !== f)
    const note = !real && kids.length ? y + 22 : null
    if (!real) y += 14
    const gap = 12
    const min = thin ? 150 : 200
    const h = 104
    const rowGap = real ? 38 : 12
    const one = kids.length <= Math.floor((W + gap) / (min + gap))
    const left = !one && real ? 22 : 0
    const cols = one ? kids.length : Math.max(1, Math.floor((W - left + gap) / (min + gap)))
    const w = one
      ? Math.min(250, (W - (cols - 1) * gap) / cols)
      : (W - left - (cols - 1) * gap) / cols
    const x0 = one ? (W - (cols * (w + gap) - gap)) / 2 : left
    const top = y + (real ? 48 : 42)
    kids.forEach((n, i) =>
      cards.push({ n, role: 'kid', i, x: x0 + (i % cols) * (w + gap), y: top + Math.floor(i / cols) * (h + rowGap), w, h })
    )
    const rows = Math.ceil(kids.length / (cols || 1)) || 0
    if (real) {
      const bus = top - 19
      const mid = (i) => x0 + i * (w + gap) + w / 2
      wires += `M${cx} ${y}V${bus}`
      if (one) wires += `M${Math.min(cx, mid(0))} ${bus}H${Math.max(cx, mid(cols - 1))}`
      else wires += `M${cx} ${bus}H6V${bus + (rows - 1) * (h + rowGap)}`
      for (let r = 0; r < rows; r++) {
        const count = Math.min(cols, kids.length - r * cols)
        const b = bus + r * (h + rowGap)
        if (!one) wires += `M6 ${b}H${Math.max(mid(count - 1), r ? 0 : cx)}`
        for (let i = 0; i < count; i++) wires += `M${mid(i)} ${b}V${b + 19}`
      }
    }
    return { cards, wires, note, height: top + rows * (h + rowGap) }
  })

  const boxStyle = (c) => ({ translate: `${c.x}px ${c.y}px`, width: `${c.w}px`, height: `${c.h}px` })

  // Oldingi joylashuv: yangi kartalar otasining eski joyidan chiqadi, ketayotganlari yangi joyiga kiradi.
  let before = new Map()
  let after = new Map()
  watch(
    view,
    (v) => {
      before = after
      after = new Map(v.cards.map((c) => [c.n, c]))
    },
    { immediate: true, flush: 'sync' }
  )
  const shift = (from, to) => `${from.x + from.w / 2 - to.w / 2}px ${from.y + from.h / 2 - to.h / 2}px`

  const onEnter = (el, done) => {
    const n = byId.value.get(el.dataset.id)
    const to = after.get(n)
    const from = before.get(n?.p) || before.get(props.current)
    if (calm || !to || !from) return done()
    el.animate(
      [
        { translate: shift(from, to), scale: 0.4, opacity: 0 },
        { translate: `${to.x}px ${to.y}px`, scale: 1, opacity: 1 }
      ],
      { ...MOVE, delay: Math.min(260, 60 + (to.i || 0) * 14), fill: 'backwards' }
    ).onfinish = done
  }
  const onLeave = (el, done) => {
    const n = byId.value.get(el.dataset.id)
    const from = before.get(n)
    const to = after.get(n?.p) || after.get(props.current)
    if (calm || !from || !to) return done()
    el.style.pointerEvents = 'none'
    el.animate([{ opacity: 1 }, { translate: shift(to, from), scale: 0.4, opacity: 0 }], {
      ...MOVE,
      duration: 380,
      fill: 'forwards'
    }).onfinish = done
  }

  watch(
    () => props.current,
    () => scroller.value?.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  )

  // Kenglik o'zgarganda (oyna, yon menyu) kartalar animatsiyasiz joyiga tushadi.
  const still = ref(true)
  let timer = 0
  const observer = new ResizeObserver(([e]) => {
    const w = Math.floor(e.contentRect.width)
    if (!w || w === width.value) return
    still.value = true
    width.value = w
    clearTimeout(timer)
    timer = setTimeout(() => (still.value = false), 80)
  })
  onMounted(() => observer.observe(stage.value))
  onBeforeUnmount(() => {
    observer.disconnect()
    clearTimeout(timer)
  })
</script>

<template>
  <div ref="scroller" class="h-full overflow-y-auto overflow-x-hidden pr-2">
    <div ref="stage" class="relative" :class="{ 'org-cards--still': still }" :style="{ height: `${view.height}px` }">
      <svg :key="current.id" class="org-cards__wires" aria-hidden="true"><path :d="view.wires" /></svg>
      <TransitionGroup :css="false" @enter="onEnter" @leave="onLeave">
        <button
          v-for="c in view.cards"
          :key="c.n.id"
          type="button"
          :data-id="c.n.id"
          class="org-card"
          :class="[`org-card--${c.role}`, `ot-kind-${c.n.kind}`]"
          :style="boxStyle(c)"
          :aria-current="c.role === 'main' || undefined"
          @click="c.role !== 'main' && emits('pick', c.n)"
        >
          <span class="org-card__icon"><component :is="ICON[c.n.kind]" /></span>
          <span class="org-card__name" :title="c.n.name">{{ c.n.name }}</span>
          <OrgTreeStats
            v-if="c.role !== 'up'"
            :node="c.n"
            :size="c.role === 'main' ? 20 : 15"
            class="org-card__stats"
          />
        </button>
      </TransitionGroup>
      <p v-if="view.note !== null" class="org-cards__note" :style="{ top: `${view.note}px` }">
        {{ $t('dashboardPage.orgTree.sameLevel') }}
      </p>
    </div>
  </div>
</template>

<style scoped>
  .org-cards__wires {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    animation: org-wires 0.5s 0.34s ease-out both;
  }
  .org-cards__wires path {
    fill: none;
    stroke: var(--ot-wire);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  @keyframes org-wires {
    from {
      clip-path: inset(0 0 100% 0);
    }
    to {
      clip-path: inset(0 0 0 0);
    }
  }
  .org-cards__note {
    position: absolute;
    inset-inline: 0;
    text-align: center;
    font-size: 14px;
    line-height: 20px;
    color: var(--fig-text-tertiary);
  }

  .org-card {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 1;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    column-gap: 10px;
    align-items: center;
    padding: 10px 12px;
    text-align: left;
    font-size: 14px;
    line-height: 18px;
    color: var(--ot-ink);
    background: var(--ot-card);
    border: 1px solid var(--ot-line);
    border-radius: 16px;
    cursor: pointer;
    transition:
      translate 0.52s cubic-bezier(0.3, 0.8, 0.3, 1),
      width 0.52s cubic-bezier(0.3, 0.8, 0.3, 1),
      height 0.52s cubic-bezier(0.3, 0.8, 0.3, 1),
      border-color 0.2s,
      box-shadow 0.2s;
  }
  .org-cards--still .org-card {
    transition: none;
  }
  .org-card:not(.org-card--main):hover {
    border-color: var(--ot-kind);
    box-shadow: 0 4px 12px rgba(16, 24, 40, 0.1);
  }
  .org-card:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .org-card__icon {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    color: var(--ot-kind);
    background: color-mix(in srgb, var(--ot-kind) 14%, var(--ot-card));
  }
  .org-card__icon :deep(svg) {
    width: 18px;
    height: 18px;
  }
  .org-card__name {
    display: -webkit-box;
    overflow: hidden;
    font-weight: 500;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
  .org-card__stats {
    grid-column: 1 / -1;
    margin-top: 8px;
  }

  .org-card--up {
    z-index: 2;
    grid-template-columns: auto auto;
    grid-template-rows: minmax(0, 1fr);
    justify-content: center;
    padding: 0 12px;
  }
  .org-card--up .org-card__icon {
    width: 24px;
    height: 24px;
    border-radius: 7px;
  }
  .org-card--up .org-card__icon :deep(svg) {
    width: 14px;
    height: 14px;
  }
  .org-card--up .org-card__name {
    -webkit-line-clamp: 1;
  }

  .org-card--main {
    z-index: 4;
    padding: 14px 18px;
    font-size: 18px;
    line-height: 24px;
    cursor: default;
    border: 2px solid var(--ot-kind);
    background: color-mix(in srgb, var(--ot-kind) 7%, var(--ot-card));
  }
  .org-card--main .org-card__name {
    font-weight: 600;
  }
  .org-card--main .org-card__icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
  }
  .org-card--main .org-card__icon :deep(svg) {
    width: 22px;
    height: 22px;
  }

  @media (prefers-reduced-motion: reduce) {
    .org-card {
      transition: none;
    }
    .org-cards__wires {
      animation: none;
    }
  }
</style>
