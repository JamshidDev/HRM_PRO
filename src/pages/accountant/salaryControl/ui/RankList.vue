<script setup>
  // Reyting ro'yxati (DAS-21161, BI uslubi): № + nom + ingichka bar (kulrang yo'lak ichida) + o'ngda qiymat.
  // Gorizontal ECharts bar o'rniga: uzun nomlar kesilmaydi (to'liq qator), qiymat har doim ko'rinadi.
  //
  // items: [{
  //   key, label,
  //   value     — bar uzunligi uchun son,
  //   text      — o'ngdagi qiymat matni,
  //   pct?      — nom yonidagi kulrang ulush («24%»),
  //   flag?     — ⚠ belgisi (tekshirilishi kerak),
  //   color?    — bar rangi (CSS rang / var(...)),
  //   segments? — [{ value, color }] bir bar ichida bir necha rang (masalan xavf darajasi),
  //   tip?      — { title, lines: [[nomi, qiymati], …] } ustiga kelganda chiqadigan izoh
  // }]
  // max: bar to'liq kengligi uchun qiymat (berilmasa eng kattasi). maxHeight: ro'yxat balandligi (skroll).
  const props = defineProps({
    items: { type: Array, default: () => [] },
    max: { type: Number, default: null },
    numbered: { type: Boolean, default: true },
    maxHeight: { type: String, default: null }
  })

  const top = computed(() => props.max ?? Math.max(0, ...props.items.map((it) => Number(it.value) || 0)))

  const width = (v) => {
    const n = Number(v) || 0
    if (!top.value || n <= 0) return '0px'
    // juda kichik qiymat ham ko'rinsin (kamida 3px)
    return `max(3px, ${Math.min(100, (n / top.value) * 100)}%)`
  }
  const segTotal = (it) => it.segments.reduce((a, s) => a + (Number(s.value) || 0), 0)

  // Ochilishda barlar 0 dan o'sib chiqadi
  const grown = ref(false)
  onMounted(() => requestAnimationFrame(() => (grown.value = true)))

  // «Barchasi» tanlansa minglab qator bo'ladi → avval PAGE ta qator chiziladi, pastga yetganda yana qo'shiladi
  // (hammasini birdan chizish sahifani ~1 s qotirardi).
  const PAGE = 60
  const shown = ref(PAGE)
  watch(
    () => props.items,
    () => (shown.value = PAGE)
  )
  // balandlik cheklanmagan ro'yxat (skroll yo'q) — hammasi birdan
  const visible = computed(() => (props.maxHeight ? props.items.slice(0, shown.value) : props.items))
  const listRef = ref(null)

  // Bitta umumiy izoh (har qatorga alohida n-tooltip emas).
  // `tip` yopilganda ham saqlanib qoladi — so'nish paytida bo'sh pufak ko'rinmasin.
  const open = ref(false)
  const tip = ref(null)
  const tipX = ref(0)
  const tipY = ref(0)
  const onEnter = (e, it) => {
    if (!it.tip) return
    const r = e.currentTarget.getBoundingClientRect()
    tipX.value = Math.round(r.left + r.width / 2)
    tipY.value = Math.round(r.top + 2)
    tip.value = it.tip
    open.value = true
  }
  const onLeave = () => (open.value = false)

  const onScroll = () => {
    onLeave()
    const el = listRef.value
    if (el && shown.value < props.items.length && el.scrollTop + el.clientHeight > el.scrollHeight - 200) {
      shown.value += PAGE
    }
  }
</script>

<template>
  <!-- Ro'yxat bo'sh — boshqa grafiklardagi kabi «Ma'lumot topilmadi» (karta bo'sh qolmasin) -->
  <p v-if="!items.length" class="rl-empty">{{ $t('salaryControl.common.empty') }}</p>
  <div v-else ref="listRef" class="rl-list" :style="maxHeight ? { maxHeight } : null" @scroll.passive="onScroll">
    <div
      v-for="(it, i) in visible"
      :key="it.key ?? i"
      class="rl-row"
      :class="{ 'rl-row--numbered': numbered }"
      @mouseenter="onEnter($event, it)"
      @mouseleave="onLeave"
    >
      <span v-if="numbered" class="rl-n">{{ i + 1 }}</span>
      <div class="rl-main">
        <div class="rl-line">
          <span class="rl-label" :class="{ 'rl-label--flag': it.flag }">
            <template v-if="it.flag">⚠ </template>{{ it.label }}
          </span>
          <span v-if="it.pct" class="rl-pct">{{ it.pct }}</span>
        </div>
        <div class="rl-track">
          <span
            v-if="it.segments"
            class="rl-fill rl-fill--stack"
            :style="{ width: grown ? width(segTotal(it)) : '0px' }"
          >
            <i
              v-for="(s, si) in it.segments.filter((x) => Number(x.value) > 0)"
              :key="si"
              :style="{ flexGrow: s.value, background: s.color }"
            />
          </span>
          <span
            v-else
            class="rl-fill"
            :style="{
              width: grown ? width(it.value) : '0px',
              background: it.color || 'var(--fig-icon-brand)'
            }"
          />
        </div>
      </div>
      <span class="rl-val">{{ it.text }}</span>
    </div>

    <n-popover
      :show="open"
      :x="tipX"
      :y="tipY"
      trigger="manual"
      placement="top"
      :show-arrow="false"
    >
      <div v-if="tip" class="rl-tip">
        <b class="rl-tip__title">{{ tip.title }}</b>
        <div v-for="(l, li) in tip.lines || []" :key="li" class="rl-tip__line">
          <span>{{ l[0] }}</span>
          <b>{{ l[1] }}</b>
        </div>
      </div>
    </n-popover>
  </div>
</template>

<style scoped>
  .rl-list {
    overflow-y: auto;
    margin: 0 -4px;
    padding: 0 4px;
  }
  .rl-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 12px;
    padding: 4px 6px;
    border-radius: 8px;
    transition: background-color 0.15s;
  }
  .rl-row--numbered {
    grid-template-columns: 20px minmax(0, 1fr) auto;
  }
  .rl-row:hover {
    background: var(--fig-bg-tertiary);
  }
  .rl-n {
    font-size: 12px;
    color: var(--fig-text-tertiary);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .rl-main {
    min-width: 0;
  }
  .rl-line {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }
  .rl-label {
    flex: 1;
    min-width: 0;
    font-size: 12.5px;
    line-height: 16px;
    color: var(--fig-text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .rl-label--flag {
    color: var(--fig-icon-red);
  }
  .rl-pct {
    flex-shrink: 0;
    font-size: 11.5px;
    color: var(--fig-text-tertiary);
    font-variant-numeric: tabular-nums;
  }
  .rl-track {
    height: 6px;
    margin-top: 4px;
    border-radius: 999px;
    background: var(--fig-bg-tertiary);
    overflow: hidden;
  }
  .rl-row:hover .rl-track {
    background: var(--fig-block-bg);
  }
  .rl-fill {
    display: flex;
    height: 100%;
    border-radius: 999px;
    transition: width 0.7s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .rl-fill--stack {
    gap: 1px;
    overflow: hidden;
  }
  .rl-fill--stack i {
    display: block;
    height: 100%;
    min-width: 2px;
  }
  .rl-val {
    font-size: 13px;
    font-weight: 600;
    color: var(--fig-text-primary);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    text-align: right;
  }
  .rl-tip {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-width: 320px;
    font-size: 12px;
  }
  .rl-tip__title {
    font-weight: 600;
    margin-bottom: 2px;
  }
  .rl-tip__line {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    color: var(--fig-text-secondary);
  }
  .rl-tip__line b {
    color: var(--fig-text-primary);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  @media (prefers-reduced-motion: reduce) {
    .rl-fill {
      transition: none;
    }
  }
  .rl-empty {
    text-align: center;
    color: var(--fig-text-tertiary);
    padding: 24px;
  }
</style>
