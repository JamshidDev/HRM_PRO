<script setup>
// Yengil qor effekti — bitta <canvas>. Uzoqdagi qor = mayda yumshoq nuqtalar, yaqindagisi = 6 qirrali
// kristallar (8 xil shakl), sekin aylanib va ag'darilib tushadi.
// Bosishlarga xalaqit bermaydi (pointer-events: none). Rang `--snow-color` CSS o'zgaruvchisidan olinadi
// (och / tungi rejimda har xil) va mavzu almashganda yangilanadi.
// OS'da «harakatni kamaytirish» yoqilgan bo'lsa — umuman chizilmaydi. Qachon ko'rsatishni chaqiruvchi hal qiladi.
const props = defineProps({
  // 1 = odatiy zichlik
  density: { type: Number, default: 1 },
  // Butun ekran emas, ota-element ichida (masalan sidebar kartasi) — `position: absolute`
  contained: { type: Boolean, default: false },
  // Rangni CSS o'zgaruvchisi o'rniga majburan berish (masalan to'q sidebarda oq qor)
  color: { type: String, default: '' }
})

const canvasRef = ref(null)
const ready = ref(false)

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// Ko'rsatish / ko'rsatmaslikni chaqiruvchi hal qiladi (v-if: «Yangi yil rejimi»)
const enabled = !reducedMotion

let ctx = null
let raf = 0
let lastTime = 0
let width = 0
let height = 0
let dpr = 1
let flakes = []
let dotSprite = null
let crystalSprites = []
let themeObserver = null
let sizeObserver = null

const rand = (a, b) => a + Math.random() * (b - a)
const CRYSTAL_KINDS = 8 // har xil shakldagi kristallar soni
const CRYSTAL_PX = 96 // kristall sprite o'lchami (katta — kichraytirilganda ham tiniq)

const cssVar = (name, fallback) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

// Uzoqdagi qor — yumshoq dumaloq nuqta (oq, chetida ingichka soya — och fonda ham ko'rinadi)
const buildDot = (color, edge) => {
  const size = 32
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, color)
  grad.addColorStop(0.4, color)
  grad.addColorStop(0.62, edge)
  grad.addColorStop(1, 'transparent')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

// Yaqindagi qor — haqiqiy qor uchqunidek 6 qirrali kristall. Shakl parametrlari bir marta tanlanadi
// (mavzu almashganda faqat rang yangilanadi, shakllar o'zgarmaydi): shoxchalar soni, joyi, uzunligi,
// markazda olti burchak yoki yulduzcha.
const makeCrystalSpec = () => {
  const branchCount = Math.floor(rand(2, 4.99))
  return {
    w: rand(0.028, 0.042), // chiziq qalinligi (o'lchamga nisbatan)
    branches: Array.from({ length: branchCount }, (_, i) => ({
      at: 0.28 + (i / branchCount) * 0.55 + rand(-0.04, 0.04), // qirra bo'ylab joyi
      len: rand(0.18, 0.42) * (1 - i / (branchCount + 1.5)), // uchiga qarab qisqaradi
      angle: rand(0.85, 1.1) // ~60° atrofida
    })),
    tipFork: Math.random() < 0.5,
    core: Math.random() < 0.55 ? 'hex' : 'star'
  }
}
const crystalSpecs = Array.from({ length: CRYSTAL_KINDS }, makeCrystalSpec)

const buildCrystal = (spec, color, edge) => {
  const size = CRYSTAL_PX
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const R = size * 0.42 // qirra uzunligi
  const w = size * spec.w

  g.translate(size / 2, size / 2)
  g.lineCap = 'round'
  g.lineJoin = 'round'

  // Bitta qirra tuzilishi 6 marta takrorlanadi (simmetriya)
  const drawArms = (lineWidth) => {
    g.lineWidth = lineWidth
    for (let k = 0; k < 6; k++) {
      g.save()
      g.rotate((k * Math.PI) / 3)
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0, -R)
      for (const br of spec.branches) {
        const y = -R * br.at
        const l = R * br.len
        g.moveTo(0, y)
        g.lineTo(-Math.sin(br.angle) * l, y - Math.cos(br.angle) * l)
        g.moveTo(0, y)
        g.lineTo(Math.sin(br.angle) * l, y - Math.cos(br.angle) * l)
      }
      if (spec.tipFork) {
        const l = R * 0.12
        g.moveTo(0, -R * 0.9)
        g.lineTo(-l * 0.8, -R * 0.9 - l)
        g.moveTo(0, -R * 0.9)
        g.lineTo(l * 0.8, -R * 0.9 - l)
      }
      g.stroke()
      g.restore()
    }
  }

  // Ikki qatlam: avval kengroq ingichka chet, ustidan asosiy rang
  g.strokeStyle = edge
  drawArms(w * 2.3)
  g.strokeStyle = color
  g.fillStyle = color
  g.shadowColor = color
  g.shadowBlur = size * 0.03
  drawArms(w)

  // Markaz
  g.beginPath()
  const cr = R * (spec.core === 'hex' ? 0.16 : 0.1)
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + Math.PI / 6
    g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * cr, Math.sin(a) * cr)
  }
  g.closePath()
  if (spec.core === 'hex') {
    g.lineWidth = w * 0.8
    g.stroke()
  } else {
    g.fill()
  }
  return c
}

const buildSprites = () => {
  const color = props.color || cssVar('--snow-color', '#ffffff')
  const edge = cssVar('--snow-edge', 'rgba(64, 104, 160, 0.5)')
  dotSprite = buildDot(color, edge)
  crystalSprites = crystalSpecs.map((spec) => buildCrystal(spec, color, edge))
}

const makeFlake = (initial) => {
  const z = rand(0.3, 1) // chuqurlik: 0.3 uzoq … 1 yaqin
  // Uzoqdagilar — nuqta, yaqindagilarning ko'pi — kristall
  const crystal = z > 0.4 && Math.random() < 0.7
  return {
    x: rand(0, width),
    y: initial ? rand(-height, height) : rand(-60, -20),
    z,
    crystal,
    sprite: crystal ? Math.floor(Math.random() * CRYSTAL_KINDS) : -1,
    // Kristall radiusi 4–12 px, nuqta 1–3.5 px
    r: crystal ? rand(4.5, 9) * (0.55 + z * 0.75) : rand(1.1, 3) * z * 1.5,
    speed: (crystal ? rand(18, 32) : rand(22, 38)) * (0.4 + z),
    alpha: crystal ? rand(0.6, 0.95) : rand(0.45, 0.85) * (0.35 + z * 0.65),
    swayAmp: rand(8, 26) * z,
    swayFreq: rand(0.4, 1.1),
    phase: rand(0, Math.PI * 2),
    // Aylanish va «ag'darilish» (yon tomondan ko'ringanda torayadi)
    rot: rand(0, Math.PI * 2),
    spin: rand(0.25, 0.9) * (Math.random() < 0.5 ? 1 : -1),
    flip: rand(0, Math.PI * 2),
    flipSpeed: rand(0.4, 1.3)
  }
}

const resize = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  const box = props.contained ? canvas.parentElement : null
  width = box ? box.clientWidth : window.innerWidth
  height = box ? box.clientHeight : window.innerHeight
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)

  // Zichlik ekran maydoniga qarab (telefonda kamroq)
  const min = props.contained ? 12 : 50
  const target = Math.round(Math.min(180, Math.max(min, (width * height) / 9000)) * props.density)
  if (flakes.length < target) {
    for (let i = flakes.length; i < target; i++) flakes.push(makeFlake(true))
  } else {
    flakes.length = target
  }
}

const frame = (time) => {
  raf = requestAnimationFrame(frame)
  // Tab almashganda katta sakrash bo'lmasin
  const dt = Math.min((time - (lastTime || time)) / 1000, 0.05)
  lastTime = time
  const t = time / 1000
  // Sekin o'zgaruvchi umumiy shamol
  const wind = Math.sin(t * 0.13) * 14 + Math.sin(t * 0.047 + 1.3) * 8

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  for (const f of flakes) {
    f.y += f.speed * dt
    f.x += (wind * f.z + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * dt
    if (f.y - f.r > height) Object.assign(f, makeFlake(false))
    if (f.x < -20) f.x = width + 20
    else if (f.x > width + 20) f.x = -20
    const d = f.r * 2
    ctx.globalAlpha = f.alpha
    if (f.crystal) {
      f.rot += f.spin * dt
      f.flip += f.flipSpeed * dt
      const cos = Math.cos(f.rot)
      const sin = Math.sin(f.rot)
      const sx = 0.35 + 0.65 * Math.abs(Math.cos(f.flip)) // ag'darilish
      // dpr · translate · rotate · scale(sx, 1)
      ctx.setTransform(dpr * cos * sx, dpr * sin * sx, -dpr * sin, dpr * cos, dpr * f.x, dpr * f.y)
      ctx.drawImage(crystalSprites[f.sprite], -f.r, -f.r, d, d)
    } else {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.drawImage(dotSprite, f.x - f.r, f.y - f.r, d, d)
    }
  }
  ctx.globalAlpha = 1
}

onMounted(() => {
  if (!enabled || !canvasRef.value) return
  ctx = canvasRef.value.getContext('2d')
  buildSprites()
  resize()
  window.addEventListener('resize', resize)
  if (props.contained && canvasRef.value.parentElement) {
    sizeObserver = new ResizeObserver(resize)
    sizeObserver.observe(canvasRef.value.parentElement)
  }
  // Mavzu (och / tungi) almashganda rang yangilanadi
  themeObserver = new MutationObserver(buildSprites)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  raf = requestAnimationFrame(frame)
  requestAnimationFrame(() => (ready.value = true))
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
  themeObserver?.disconnect()
  sizeObserver?.disconnect()
})
</script>

<template>
  <canvas v-if="enabled" ref="canvasRef" class="snow-fall" :class="{ 'is-ready': ready, 'is-contained': contained }" aria-hidden="true"></canvas>
</template>

<style scoped>
.snow-fall {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.2s ease;
}

.snow-fall.is-contained {
  position: absolute;
}

.snow-fall.is-ready {
  opacity: 1;
}
</style>
