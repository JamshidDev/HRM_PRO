<script setup>
// Sidebar kartasi chetidagi uzun archa shoxi: o'ng chet bo'ylab tepadan pastgacha, pastki o'ng burchakda aylanib,
// pastki chet bo'ylab chapga. Komponent kartaning o'zi kattaligida turadi (ResizeObserver) — chiziq kartaning
// o'ng va pastki chetida. Haqiqiyroq ko'rinish uchun: poya + undan chiqqan mayda shoxchalar (har birida ignalar),
// 4 xil yashil, ignalar uchlari ochroq. Bezaklar: qubba, rezavor, shar, qor. Bosishlarga xalaqit bermaydi.
import { BULB_COLORS, leafPath } from './wreathShapes.js'
import LightBulb from './LightBulb.vue'

const props = defineProps({
  // Karta burchak radiusi (px) — shox burchakda shu yoy bo'ylab aylanadi
  radius: { type: Number, default: 24 },
  // Tepada / chapda chetdan qancha ichkarida boshlanadi (px)
  inset: { type: Number, default: 14 },
  // Shox shu kenglik bilan BIR MARTA chiziladi (ochiq sidebar kartasi ~264px); karta torayganda chap tomoni
  // shunchaki kesiladi (clip-path) — ochilib-yopilganda qayta chizilmaydi, pastki qism silliq kirib-chiqadi
  drawWidth: { type: Number, default: 280 }
})

const rootRef = ref(null)
const box = ref({ w: 0, h: 0 })
let observer = null

const f = (n) => n.toFixed(1)
const num = (v) => Math.round(v * 10) / 10
const seeded = (seed) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// Markaziy chiziq: (W, inset) → pastga (W, H − r) → yoy → (W − r, H) → chapga (inset, H).
// pointAt(s) — yoy uzunligi bo'yicha nuqta va yo'nalish burchagi.
const makeLine = (W, H, r, inset) => {
  const L1 = H - r - inset
  const L2 = (Math.PI / 2) * r
  const L3 = W - r - inset
  const total = L1 + L2 + L3
  const pointAt = (s) => {
    if (s <= L1) return { x: W, y: inset + s, a: Math.PI / 2 }
    if (s <= L1 + L2) {
      const t = (s - L1) / r // 0 … π/2
      return { x: W - r + Math.cos(t) * r, y: H - r + Math.sin(t) * r, a: Math.PI / 2 + t }
    }
    return { x: W - r - (s - L1 - L2), y: H, a: Math.PI }
  }
  return { total, pointAt }
}

const shape = computed(() => {
  const { w: W, h: H } = box.value
  if (W < 60 || H < 80) return null
  // Tasodif yo'l bo'ylab POZITSIYAGA bog'langan: har nuqta o'z seed'i bilan. Shunda sidebar ochilib-yopilganda
  // (karta eni o'zgarib qayta chizilganda) o'ng chetdagi va burchak yonidagi shoxlar aynan o'z joyida qoladi —
  // faqat pastki chetning chap uchi uzayadi / qisqaradi.
  let rnd = seeded(31)
  const reseed = (s, salt) => (rnd = seeded(Math.round(s * 8) * 131 + salt))
  const rr = (a, b) => a + rnd() * (b - a)
  const { total, pointAt } = makeLine(W, H, props.radius, props.inset)
  // Tabiiy egri-bugri: chiziqdan yon tomonga notekis to'lqin (bir necha chastota aralash)
  const wob = (s) => Math.sin(s * 0.019 + 0.4) * 3.6 + Math.sin(s * 0.052 + 1.7) * 1.9 + Math.sin(s * 0.11 + 2.9) * 0.8
  // Qalinlik ham notekis: ba'zi joylari paxmoqroq, ba'zisi siyrakroq
  // Oxirgi ~50px da (pastki chetning chap uchi) shox ingichkalashib tugaydi — kesilgan bo'lib ko'rinmasin
  const thick = (s) =>
    (0.82 + 0.22 * Math.sin(s * 0.027 + 0.8) + 0.12 * Math.sin(s * 0.071 + 2.2)) *
    Math.min(1, Math.max(0.25, (total - s) / 50))
  const P = (s) => {
    const p = pointAt(s)
    const o = wob(s)
    return { x: p.x - Math.sin(p.a) * o, y: p.y + Math.cos(p.a) * o, a: p.a }
  }

  const layers = ['', '', '', ''] // to'q → och (poyadagi qo'zg'almas ignalar)
  // depth: 0 = ichkari (to'qroq), 1 = uchlar (ochroq)
  const add = (d, depth, into = layers) => {
    const k = Math.min(3, Math.max(0, Math.floor(rnd() * 2.2 + depth * 1.8)))
    into[k] += d
  }

  // Poya
  let stem = ''
  // Poya (va to'q asos) uchidan ~36px oldin tugaydi — ingichka uchi faqat ignalardan iborat
  for (let s = 0; s <= total - 36; s += 6) {
    const p = P(s)
    stem += `${stem ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`
  }

  // 1) Poyaning o'zidagi kalta ignalar (asos zichligi)
  for (let s = 0; s < total; s += 1.4) {
    reseed(s, 1)
    const p = P(s)
    for (let k = 0; k < 3; k++) {
      const side = rnd() < 0.5 ? -1 : 1
      const a = p.a + side * rr(0.5, 2.4)
      const l = rr(9, 14) * thick(s)
      add(leafPath(p.x + Math.cos(a) * l * 0.42, p.y + Math.sin(a) * l * 0.42, a, l, 0.12), 0)
    }
  }

  // 2) Mayda shoxchalar: poyadan oldinga-yon tomonga chiqadi, har birida ikki qator igna (oldinga qaragan)
  const twigs = []
  let side = 1
  for (let s = 4; s < total - 4; s += rr(4, 6)) {
    reseed(s, 2)
    const p = P(s)
    side = -side
    const a = p.a + side * rr(0.45, 1.3)
    const len = rr(15, 22) * thick(s)
    const ex = p.x + Math.cos(a) * len
    const ey = p.y + Math.sin(a) * len
    // Shoxcha biroz egilgan (to'g'ri chiziq emas)
    const bend = rr(-3, 3)
    const mx = (p.x + ex) / 2 - Math.sin(a) * bend
    const my = (p.y + ey) / 2 + Math.cos(a) * bend
    twigs.push(`M${f(p.x)} ${f(p.y)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`)
    const n = Math.round(len / 1.4)
    for (let i = 1; i <= n; i++) {
      const t = i / n
      // Egilgan shoxcha bo'ylab (kvadratik egri)
      const x = (1 - t) ** 2 * p.x + 2 * (1 - t) * t * mx + t * t * ex
      const y = (1 - t) ** 2 * p.y + 2 * (1 - t) * t * my + t * t * ey
      const nl = rr(7, 10) * (1 - t * 0.35) * Math.min(1, thick(s) + 0.2)
      for (const sd of [-1, 1]) {
        const na = a + sd * rr(0.7, 1.05)
        add(leafPath(x + Math.cos(na) * nl * 0.45, y + Math.sin(na) * nl * 0.45, na, nl, 0.13), 0.25 + t * 0.6)
      }
    }
    // Shoxcha uchi — oldinga qaragan och igna
    add(leafPath(ex + Math.cos(a) * 2.5, ey + Math.sin(a) * 2.5, a, 5.5, 0.12), 1)
  }

  // 3) Bezaklar — har ~60px da navbat bilan
  const cones = []
  const berries = []
  const balls = []
  const snow = []
  const tones = ['red', 'gold', 'blue']
  let n = 0
  for (let s = 40; s < total - 20; s += rr(52, 70)) {
    reseed(s, 3)
    const p = P(s)
    const x = p.x + rr(-2, 2)
    const y = p.y + rr(-2, 2)
    const kind = n % 4
    if (kind === 0) cones.push({ x: num(x), y: num(y), a: num((p.a * 180) / Math.PI - 90 + rr(-25, 25)) })
    else {
      for (let k = 0; k < 4; k++) berries.push({ x: num(x + rr(-3, 3)), y: num(y + rr(-3, 3)), r: num(rr(1.5, 2)) })
    }
    if (kind === 2 || kind === 3) {
      // Shar shoxdan pastga osilgan (pastki chetda — chet ostiga emas, biroz ichkariga)
      const by = p.a > 2.5 ? y - 7 : y + 8
      balls.push({ x: num(x + rr(-2, 2)), y: num(by), r: num(rr(3.6, 4.6)), tone: tones[n % 3] })
    }
    const q = P(s + 28)
    const rx = rr(5, 7.5)
    const ry = rr(2.4, 3.4)
    snow.push(
      `M${f(q.x - rx)} ${f(q.y + 1)}C${f(q.x - rx * 0.7)} ${f(q.y - ry * 1.5)} ${f(q.x + rx * 0.6)} ${f(q.y - ry * 1.6)} ${f(q.x + rx)} ${f(q.y + 1)}Q${f(q.x)} ${f(q.y + ry * 0.8)} ${f(q.x - rx)} ${f(q.y + 1)}Z`
    )
    n++
  }
  // 4) Chiroqlar (simsiz) — har ~24px da, shox ichida yon tomonga chiqib; uchi tashqariga / pastga
  const lights = []
  let li = 0
  for (let s = 18; s < total - 10; s += rr(20, 28)) {
    reseed(s, 4)
    const p = P(s)
    const sd = li % 2 ? 1 : -1
    const off = rr(4, 9) * sd
    lights.push({
      x: num(p.x - Math.sin(p.a) * off),
      y: num(p.y + Math.cos(p.a) * off),
      // Uchi shox yo'nalishi bo'ylab pastga + yon tomonga og'gan
      angle: num((p.a * 180) / Math.PI - 90 + sd * rr(20, 50)),
      color: BULB_COLORS[li % BULB_COLORS.length]
    })
    li++
  }

  return { layers, stem, twigs: twigs.join(''), cones, berries, balls, snow, lights }
})

const COLORS = ['#0f3a22', '#1d4f32', '#2f6e45', '#5a9466']
const TONES = {
  red: ['#ff9a9a', '#d63a3a', '#7a1520'],
  gold: ['#fff4c4', '#e3b341', '#8a5d0c'],
  blue: ['#c2dcff', '#3b82d6', '#173f7a']
}

let resizeTimer = 0
const measure = () => {
  const el = rootRef.value
  if (!el) return
  // 20px qadam bilan — har pikselda qayta qurilmasin
  // Eni — kamida `drawWidth` (yopiq holatda ochilsa ham qayta chizish shart bo'lmasin); balandlik 20px qadam bilan
  const w = Math.max(props.drawWidth, Math.round(el.offsetWidth / 20) * 20)
  const h = Math.round(el.offsetHeight / 20) * 20
  if (w !== box.value.w || h !== box.value.h) box.value = { w, h }
}

onMounted(() => {
  measure()
  // Ochilish / yopilish animatsiyasi paytida har kadrda qayta qurmaslik uchun — o'lcham to'xtagach bir marta
  observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(measure, 120)
  })
  if (rootRef.value) observer.observe(rootRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(resizeTimer)
})
</script>

<template>
  <div ref="rootRef" class="border-garland" aria-hidden="true">
    <svg v-if="shape" class="border-garland__base" :width="box.w" :height="box.h">
      <defs>
        <radialGradient v-for="(c, k) in TONES" :id="'bgBall-' + k" :key="k" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" :stop-color="c[0]" />
          <stop offset="0.55" :stop-color="c[1]" />
          <stop offset="1" :stop-color="c[2]" />
        </radialGradient>
        <radialGradient id="bgBerry" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#ff8080" />
          <stop offset="0.55" stop-color="#cf1f2b" />
          <stop offset="1" stop-color="#6d0d14" />
        </radialGradient>
        <linearGradient id="bgCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#9a6436" />
          <stop offset="1" stop-color="#4f2c12" />
        </linearGradient>
      </defs>
      <!-- To'liqlik beruvchi to'q asos -->
      <path :d="shape.stem" fill="none" stroke="#0d3320" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />
      <path :d="shape.stem" fill="none" stroke="#5a3d27" stroke-width="1.8" stroke-linecap="round" />
      <path :d="shape.twigs" fill="none" stroke="#4a3a26" stroke-width="0.6" stroke-linecap="round" />
      <path v-for="(d, i) in shape.layers" :key="'n' + i" :d="d" :fill="COLORS[i]" />

      <g v-for="(c, i) in shape.cones" :key="'c' + i" :transform="`rotate(${c.a} ${c.x} ${c.y})`">
        <ellipse :cx="c.x" :cy="c.y" rx="3.4" ry="5.2" fill="url(#bgCone)" />
        <path
          v-for="k in 5"
          :key="k"
          :d="`M ${c.x - 3.2 + Math.abs(k - 3) * 0.5} ${c.y - 4.8 + k * 1.7} q ${3.2 - Math.abs(k - 3) * 0.5} 1.5 ${6.4 - Math.abs(k - 3)} 0`"
          fill="none"
          stroke="#3a1f0b"
          stroke-width="0.5"
        />
      </g>
      <circle v-for="(b, i) in shape.berries" :key="'r' + i" :cx="b.x" :cy="b.y" :r="b.r" fill="url(#bgBerry)" />
      <g v-for="(b, i) in shape.balls" :key="'b' + i">
        <rect :x="b.x - 1.3" :y="b.y - b.r - 1.5" width="2.6" height="1.9" rx="0.5" fill="#d9b85c" />
        <circle :cx="b.x" :cy="b.y" :r="b.r" :fill="`url(#bgBall-${b.tone})`" />
        <ellipse
          :cx="b.x - b.r * 0.35"
          :cy="b.y - b.r * 0.35"
          :rx="b.r * 0.3"
          :ry="b.r * 0.18"
          fill="#fff"
          opacity="0.85"
        />
      </g>
      <path v-for="(d, i) in shape.snow" :key="'s' + i" :d="d" fill="#f4f8ff" />
      <LightBulb
        v-for="(l, i) in shape.lights"
        :key="'li' + i"
        :x="l.x"
        :y="l.y"
        :angle="l.angle"
        :color="l.color"
      />
    </svg>
    <!-- Yongan chiroqlar: ikki guruh navbat bilan miltillaydi -->
    <template v-if="shape">
      <svg
        v-for="group in 2"
        :key="group"
        class="lights-lit"
        :class="{ 'lights-lit--odd': group === 2 }"
        :width="box.w"
        :height="box.h"
      >
        <LightBulb
          v-for="(l, i) in shape.lights.filter((_, n) => n % 2 === group - 1)"
          :key="i"
          :x="l.x"
          :y="l.y"
          :angle="l.angle"
          :color="l.color"
          lit
        />
      </svg>
    </template>
  </div>
</template>

<style scoped>
.border-garland {
  pointer-events: none;
  /* Faqat CHAP tomon kesiladi (karta chap chetidan 12px ichkarida — yumaloq burchak oldida); tepa / o'ng / past
     tomonda ignalar chetdan chiqib tura oladi. Karta eni o'zgarganda pastki qism shu bilan silliq ochiladi / yopiladi */
  clip-path: inset(-60px -60px -60px 12px);
}

/* Soya faqat qimirlamaydigan qatlamda: bir marta chiziladi */
.border-garland__base {
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.3));
}

.border-garland svg {
  /* O'ng-pastki burchakka bog'langan: o'lcham 20px qadam bilan yaxlitlansa ham chiziq aynan chetda turadi */
  position: absolute;
  right: 0;
  bottom: 0;
  overflow: visible;
}
</style>
