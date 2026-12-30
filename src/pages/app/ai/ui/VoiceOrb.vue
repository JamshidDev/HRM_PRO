<script setup>
  // Ovozli rejim shakli: Canvas 2D, ovoz darajasiga javob beradi, holatlar orasida silliq o'tadi.
  import { drawOrb } from './orbShape.js'

  const props = defineProps({
    // Har kadrda o'qiladigan, reaktiv bo'lmagan obyekt: { low, mid, high, all }.
    levels: { type: Object, required: true },
    state: { type: String, default: 'idle' }
  })

  // [och, to'q]: har holatning o'z rangi bor, tinglash va gapirish adashmaydi.
  const PALETTES = {
    idle: ['#9cc4f5', '#5e94dd'],
    listening: ['#2e90fa', '#1261d6'],
    thinking: ['#7a86f8', '#4338ca'],
    speaking: ['#22c3b6', '#0b7f86'],
    error: ['#f97066', '#b42318']
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const COLORS = Object.fromEntries(Object.entries(PALETTES).map(([k, v]) => [k, v.map(hex)]))

  const canvasRef = ref(null)
  const slow = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.15 : 1
  const s = { c: PALETTES.idle.map(hex), l: 0, p: 0, t: 0, think: 0 }
  let speed = 0.6
  let last = 0
  let raf = 0

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const cv = canvasRef.value
    if (!cv?.clientWidth) return
    const dt = Math.min((now - (last || now)) / 1000, 0.05)
    last = now
    // Silliqlash vaqtga bog'langan: 60 va 144 Hz ekranda bir xil.
    const ease = (rate) => 1 - Math.exp(-rate * dt)

    const thinking = props.state === 'thinking'
    s.t += dt * slow
    s.think += ((thinking ? 1 : 0) - s.think) * ease(4)
    speed += ((thinking ? 1.8 : 0.6 + s.l * 0.6) - speed) * ease(3)
    s.p += dt * speed * slow
    const level = props.levels.all || 0
    // O'ylashda yengil nafas oladi.
    const goal = Math.max(level, thinking ? 0.14 + 0.08 * Math.sin(s.t * 2.4) : 0.04)
    s.l += (goal - s.l) * ease(goal > s.l ? 11 : 5)
    const to = COLORS[props.state] || COLORS.idle
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++) s.c[i][j] += (to[i][j] - s.c[i][j]) * ease(5)

    const w = Math.round(cv.clientWidth * Math.min(window.devicePixelRatio || 1, 2))
    if (cv.width !== w) cv.width = cv.height = w
    const g = cv.getContext('2d')
    g.clearRect(0, 0, w, w)
    drawOrb(g, w, s)
  }

  onMounted(() => (raf = requestAnimationFrame(frame)))
  onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <canvas ref="canvasRef" class="voice-orb" aria-hidden="true"></canvas>
</template>

<style scoped>
  .voice-orb {
    display: block;
    width: 100%;
    aspect-ratio: 1;
  }
</style>
