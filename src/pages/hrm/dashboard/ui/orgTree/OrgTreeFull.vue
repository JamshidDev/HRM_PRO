<script setup>
  // Daraxtning canvas ko'rinishlari: sahna, zoom tugmalari va hover oynachasi.
  import { Add20Regular, FullScreenMaximize20Regular, Subtract20Regular } from '@vicons/fluent'
  import OrgTreeStats from './OrgTreeStats.vue'
  import { createCircleCanvas } from './circleCanvas.js'
  import { createFullCanvas } from './fullCanvas.js'
  import { createSpreadCanvas } from './spreadCanvas.js'

  const props = defineProps({
    tree: { type: Object, required: true },
    current: { type: Object, required: true },
    // full — kartalar; circles — butun doiralar; spread / flow — yoyilgan va oqim
    view: { type: String, default: 'full' },
    // Qidiruvda topilgan tuzilmalar (Set) yoki null
    marks: { type: Object, default: null }
  })
  const emits = defineEmits(['pick', 'close', 'up'])

  const isSpread = computed(() => ['spread', 'flow'].includes(props.view))

  const el = ref(null)
  const canvas = ref(null)
  const lights = ref(null)
  const tip = shallowRef(null)
  let scene = null

  onMounted(() => {
    const create = { full: createFullCanvas, circles: createCircleCanvas }[props.view] ?? createSpreadCanvas
    scene = create({
      flow: props.view === 'flow',
      el: el.value,
      canvas: canvas.value,
      lights: lights.value,
      root: props.tree.root,
      onPick: (n) => emits('pick', n),
      onClose: () => emits(isSpread.value ? 'up' : 'close'),
      onHover: (v) => (tip.value = v)
    })
    if (props.current !== props.tree.root) scene.open(props.current)
    scene.mark(props.marks)
  })
  onActivated(() => scene?.start())
  onDeactivated(() => scene?.stop())
  onBeforeUnmount(() => scene?.destroy())
  watch(
    () => props.current,
    (n) => scene?.open(n)
  )
  watch(
    () => props.view,
    (v) => scene?.setFlow?.(v === 'flow')
  )
  watch(
    () => props.marks,
    (list) => scene?.mark(list)
  )

  const tipStyle = computed(() => {
    const t = tip.value
    if (!t) return null
    const x = Math.max(140, Math.min(t.stageW - 140, t.x + t.w / 2))
    // Tepada joy bo'lmasa — pastida chiqadi.
    return t.y > 110
      ? { left: `${x}px`, top: `${t.y - 10}px`, translate: '-50% -100%' }
      : { left: `${x}px`, top: `${Math.max(0, t.y + t.h) + 10}px`, translate: '-50% 0' }
  })

  const zoomButtons = [
    { key: 'zoomIn', icon: Add20Regular, run: () => scene?.zoomIn() },
    { key: 'zoomOut', icon: Subtract20Regular, run: () => scene?.zoomOut() },
    {
      key: 'fit',
      icon: FullScreenMaximize20Regular,
      run: () => (props.current === props.tree.root || isSpread.value ? scene?.fit() : emits('close'))
    }
  ]
</script>

<template>
  <div ref="el" class="org-full">
    <canvas ref="canvas" role="img" :aria-label="$t('dashboardPage.tabs.structure')" />
    <canvas ref="lights" class="org-full__top" aria-hidden="true" />

    <div v-if="tip" class="org-full__tip" :class="`ot-kind-${tip.node.kind}`" :style="tipStyle">
      <b>{{ tip.node.name }}</b>
      <span v-if="tip.node.kind === 'dept' && tip.node.p">{{ tip.node.p.name }}</span>
      <OrgTreeStats :node="tip.node" :size="14" class="mt-1" />
    </div>

    <div class="org-full__zoom">
      <button
        v-for="b in zoomButtons"
        :key="b.key"
        type="button"
        :title="$t(`dashboardPage.orgTree.${b.key}`)"
        :aria-label="$t(`dashboardPage.orgTree.${b.key}`)"
        @click="b.run"
      >
        <component :is="b.icon" />
      </button>
    </div>
  </div>
</template>

<style scoped>
  .org-full {
    position: relative;
    height: 100%;
    overflow: hidden;
    background: var(--ot-bg);
    border: 1px solid var(--ot-line);
    border-radius: 16px;
    user-select: none;
  }
  .org-full canvas {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
  }
  .org-full__top {
    cursor: grab;
    touch-action: none;
  }
  .org-full__tip {
    position: absolute;
    z-index: 3;
    display: flex;
    flex-direction: column;
    width: max-content;
    max-width: 270px;
    padding: 8px 12px;
    font-size: 13px;
    line-height: 18px;
    color: var(--ot-ink);
    background: var(--ot-card);
    border: 1px solid var(--ot-line);
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(16, 24, 40, 0.18);
    pointer-events: none;
  }
  .org-full__tip > span:not([class]) {
    color: var(--ot-sub);
  }
  .org-full__zoom {
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 2;
    overflow: hidden;
    background: var(--ot-card);
    border: 1px solid var(--ot-line);
    border-radius: 12px;
  }
  .org-full__zoom button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    color: var(--ot-ink);
    cursor: pointer;
  }
  .org-full__zoom button + button {
    border-top: 1px solid var(--ot-line);
  }
  .org-full__zoom button:hover {
    color: var(--primary-color);
  }
  .org-full__zoom :deep(svg) {
    width: 20px;
    height: 20px;
  }
</style>
