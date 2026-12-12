<script setup>
  /**
   * Yangi yil banneri ustidagi salyut (bosh sahifa va login). Bitta canvas, uzluksiz.
   * Raketa uchqun izi bilan ko'tariladi → 4 xil portlash (shar, halqa, oltin «tol», ikki rangli) →
   * uchqunlar porlab, tortishish bilan tushib, oxirida miltillab so'nadi. Ba'zan ikki raketa birga.
   * Sahifa yashirin yoki banner ekrandan tashqarida bo'lsa — to'xtaydi. OS «harakatni
   * kamaytirish» yoqilgan bo'lsa — chizilmaydi. Bosishga xalaqit bermaydi.
   */
  import { onBeforeUnmount, onMounted, ref } from 'vue'

  const canvasRef = ref(null)
  // Har portlash bitta palitradan: [asosiy, ikkinchi]
  const PALETTES = [
    ['#ffd36b', '#fff2c4'],
    ['#ff6fa1', '#ffd1e2'],
    ['#6fdcff', '#e0f8ff'],
    ['#9dff7a', '#eaffdf'],
    ['#c49bff', '#f0e6ff'],
    ['#ff9a4d', '#ffe3c9']
  ]
  const TYPES = ['peony', 'peony', 'ring', 'willow', 'duo']

  let ctx = null
  let raf = 0
  let w = 0
  let h = 0
  let last = 0
  let nextLaunch = 0
  let visible = true
  let running = false
  let rockets = []
  let sparks = []
  let ro = null
  let io = null

  // Umumiy tezlik: 1 = tabiiy, kichikroq — sekinroq va silliqroq
  const SPEED = 0.55
  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (arr) => arr[(Math.random() * arr.length) | 0]

  const resize = () => {
    const c = canvasRef.value
    if (!c) return
    const r = c.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    w = r.width
    h = r.height
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  // Faqat chap va o'ng chekkalarda — o'rtadagi «2027» / matn ustini yopmaydi
  const sideX = () => (Math.random() < 0.5 ? rand(w * 0.04, w * 0.28) : rand(w * 0.72, w * 0.96))
  const launch = (x = sideX()) => {
    const targetY = rand(h * 0.14, h * 0.42)
    // Ko'tarilish ~0.7–0.9 s, oxirida sekinlashadi
    const dur = rand(0.7, 0.9)
    rockets.push({
      x,
      y: h + 4,
      sx: x,
      sy: h + 4,
      tx: x + rand(-w * 0.04, w * 0.04),
      ty: targetY,
      t: 0,
      dur,
      type: pick(TYPES),
      pal: pick(PALETTES)
    })
  }

  const addSpark = (x, y, vx, vy, o) =>
    sparks.push({ x, y, vx, vy, life: 0, drag: 0.982, grav: 1, size: 1.5, twinkle: true, ...o })

  const explode = (r) => {
    const [main, light] = r.pal
    const R = h * rand(0.7, 0.9) // portlash kuchi (px/s)
    if (r.type === 'ring') {
      const n = 36
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        addSpark(r.x, r.y, Math.cos(a) * R, Math.sin(a) * R * 0.85, {
          color: main,
          max: rand(1, 1.3),
          size: 1.7
        })
      }
      for (let i = 0; i < 14; i++) {
        const a = rand(0, Math.PI * 2)
        const s = R * rand(0.1, 0.35)
        addSpark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, {
          color: light,
          max: rand(0.6, 0.9),
          size: 1.2
        })
      }
    } else if (r.type === 'willow') {
      // Oltin «tol»: sekin, uzoq yashaydi, pastga osilib tushadi
      const n = 46
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2)
        const s = R * rand(0.35, 0.75)
        addSpark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, {
          color: Math.random() < 0.7 ? '#ffcf6b' : '#fff1c2',
          max: rand(1.6, 2.2),
          drag: 0.965,
          grav: 1.25,
          size: 1.3
        })
      }
    } else {
      // Shar (peony) yoki ikki rangli (duo): ichki va tashqi qatlam
      const n = 52
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand(-0.06, 0.06)
        const s = R * rand(0.75, 1)
        const outer = r.type === 'duo' ? main : Math.random() < 0.15 ? '#ffffff' : main
        addSpark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, {
          color: outer,
          max: rand(1.1, 1.5),
          size: 1.6
        })
      }
      const inner = r.type === 'duo' ? pick(PALETTES)[0] : light
      for (let i = 0; i < 22; i++) {
        const a = rand(0, Math.PI * 2)
        const s = R * rand(0.2, 0.5)
        addSpark(r.x, r.y, Math.cos(a) * s, Math.sin(a) * s, {
          color: inner,
          max: rand(0.8, 1.1),
          size: 1.3
        })
      }
    }
    // Portlash chaqnashi
    sparks.push({ flash: true, x: r.x, y: r.y, life: 0, max: 0.12, color: light })
  }

  const dot = (x, y, r, color, alpha) => {
    // Yumshoq porlash + yorqin markaz
    ctx.globalAlpha = alpha * 0.1
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r * 2.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const frame = (t) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    const dt = Math.min((t - (last || t)) / 1000, 0.05) * SPEED
    last = t

    // Iz qoldirib so'nish: oldingi kadr qisman o'chiriladi (fon shaffof qoladi)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(0,0,0,0.17)'
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'

    if (t >= nextLaunch) {
      launch()
      // Ba'zan ikkinchi raketa ham birga
      if (Math.random() < 0.3) launch()
      nextLaunch = t + rand(1300, 2300)
    }

    rockets = rockets.filter((r) => {
      r.t += dt
      const k = Math.min(r.t / r.dur, 1)
      const e = 1 - Math.pow(1 - k, 3) // oxirida sekinlashadi
      r.x = r.sx + (r.tx - r.sx) * e
      r.y = r.sy + (r.ty - r.sy) * e
      dot(r.x, r.y, 1.4, '#fff4d6', 1)
      // Raketa izi — mayda uchqunlar
      if (Math.random() < 0.8)
        addSpark(r.x + rand(-0.8, 0.8), r.y + 2, rand(-8, 8), rand(10, 30), {
          color: '#ffcf8a',
          max: rand(0.25, 0.45),
          size: 0.9,
          grav: 0.3,
          twinkle: false
        })
      if (k >= 1) {
        explode(r)
        return false
      }
      return true
    })

    const g = h * 0.5 // tortishish, px/s²
    sparks = sparks.filter((p) => {
      p.life += dt
      if (p.life >= p.max) return false
      const k = 1 - p.life / p.max
      if (p.flash) {
        dot(p.x, p.y, 2.5 * k + 1, p.color, k * 0.45)
        return true
      }
      // Havo qarshiligi kadr tezligiga bog'liq bo'lmasin
      const drag = Math.pow(p.drag, dt * 60)
      const px = p.x
      const py = p.y
      p.vx *= drag
      p.vy = p.vy * drag + g * p.grav * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      // Uchqun ortidan ingichka chiziq — silliq iz
      ctx.globalAlpha = k * 0.55
      ctx.strokeStyle = p.color
      ctx.lineWidth = p.size * 0.7
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      // Oxirgi uchdan birida miltillaydi
      const tw = p.twinkle && k < 0.35 ? (Math.random() < 0.5 ? 0.25 : 1) : 1
      dot(p.x, p.y, p.size * (0.5 + k * 0.6), p.color, k * tw)
      return true
    })
    ctx.globalAlpha = 1
  }

  const sync = () => {
    const should = visible && document.visibilityState === 'visible'
    if (should && !running) {
      running = true
      last = 0
      raf = requestAnimationFrame(frame)
    } else if (!should && running) {
      running = false
      cancelAnimationFrame(raf)
    }
  }

  onMounted(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const c = canvasRef.value
    ctx = c.getContext('2d')
    resize()
    ro = new ResizeObserver(resize)
    ro.observe(c)
    io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      sync()
    })
    io.observe(c)
    document.addEventListener('visibilitychange', sync)
    sync()
  })

  onBeforeUnmount(() => {
    running = false
    cancelAnimationFrame(raf)
    ro?.disconnect()
    io?.disconnect()
    document.removeEventListener('visibilitychange', sync)
  })
</script>

<template>
  <canvas ref="canvasRef" class="banner-fireworks" aria-hidden="true"></canvas>
</template>

<style scoped>
  .banner-fireworks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
</style>
