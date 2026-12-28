<script setup>
  // Medalning 3D ko'rinishi: sudrab aylantiriladi, g'ildirak / ikki barmoq bilan kattalashadi.
  import { Add20Regular, Subtract20Regular } from '@vicons/fluent'
  import { createMedalScene } from './medalScene.js'

  const props = defineProps({
    medal: { type: Object, required: true }
  })

  const canvasRef = ref(null)
  const status = ref('loading') // loading | ready | error
  let scene = null

  const pointers = new Map()
  let pinch = 0

  const onDown = (e) => {
    canvasRef.value.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    pinch = 0
  }
  const onMove = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      const gap = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinch) scene?.zoom(gap / pinch)
      pinch = gap
      return
    }
    scene?.drag(dx, dy)
  }
  const onUp = (e) => {
    pointers.delete(e.pointerId)
    pinch = 0
  }

  const KEYS = { ArrowLeft: [-35, 0], ArrowRight: [35, 0], ArrowUp: [0, -25], ArrowDown: [0, 25] }
  const onKey = (e) => {
    const move = KEYS[e.key]
    if (!move) return
    e.preventDefault()
    scene?.drag(...move)
  }

  onMounted(async () => {
    try {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      scene = createMedalScene(canvasRef.value, { calm })
      await scene.load(props.medal.model)
      status.value = 'ready'
    } catch {
      // WebGL o'chiq yoki model yuklanmadi: oddiy rasm ko'rsatiladi
      status.value = 'error'
    }
  })
  onBeforeUnmount(() => {
    scene?.dispose()
    scene = null
  })
</script>

<template>
  <div class="relative h-full overflow-hidden rounded-2xl bg-surface-ground">
    <canvas
      ref="canvasRef"
      class="absolute inset-0 block h-full w-full touch-none cursor-grab rounded-2xl outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      :class="status !== 'ready' && 'invisible'"
      tabindex="0"
      role="img"
      :aria-label="medal.name"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @dblclick="scene?.spin()"
      @wheel.prevent="scene?.zoom(Math.exp(-$event.deltaY * 0.0012))"
      @keydown="onKey"
    ></canvas>

    <div v-if="status === 'loading'" class="absolute inset-0 grid place-items-center">
      <n-spin />
    </div>
    <div
      v-else-if="status === 'error'"
      class="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center"
    >
      <img :src="medal.image" :alt="medal.name" class="block max-h-[70%] object-contain" />
      <span class="text-sm text-textColor2">{{ $t('medal3d.error') }}</span>
    </div>

    <template v-if="status === 'ready'">
      <div class="absolute bottom-3 left-3 flex gap-2">
        <n-button secondary @click="scene?.face(false)">{{ $t('medal3d.front') }}</n-button>
        <n-button secondary @click="scene?.face(true)">{{ $t('medal3d.back') }}</n-button>
      </div>
      <div class="absolute bottom-3 right-3 flex gap-2">
        <n-button secondary :aria-label="$t('medal3d.zoomOut')" @click="scene?.zoom(1 / 1.3)">
          <template #icon><Subtract20Regular /></template>
        </n-button>
        <n-button secondary :aria-label="$t('medal3d.zoomIn')" @click="scene?.zoom(1.3)">
          <template #icon><Add20Regular /></template>
        </n-button>
      </div>
    </template>
  </div>
</template>
