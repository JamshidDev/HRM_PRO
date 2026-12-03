<script setup>
// Kartaning ustiga yog'ib to'planadigan qor + o'ng tomonda qor ichida yotgan archa (qarag'ay) shoxchasi.
// Qor 0 dan boshlab sekin qalinlashadi (chapda qalinroq, chap burchakdan osilib turadi).
// Shoxcha bosilsa — o'ngdan shamol esadi: shoxcha chapga egiladi, qor chapga surilib uchib ketadi
// va yana 0 dan to'plana boshlaydi. «Yangi yil rejimi»da (chaqiruvchi v-if), «harakatni kamaytirish» o'chiq bo'lsa chiqadi.
// Ota element `position: relative` bo'lishi va `overflow` kesmasligi kerak (karta o'ramasi).
import i18n from '@/i18n/index.js'
import {
  JH,
  JSCALE,
  JW,
  buildCapHighlight,
  buildCapPath,
  buildJuniper,
  buildJuniperClip,
  capHeight,
  createCapProfile,
  rand
} from './snowCapShapes.js'

const { t } = i18n.global

const props = defineProps({
  // Qorning eng katta qalinligi (px)
  maxHeight: { type: Number, default: 18 },
  // To'planish tezligi: shu soniyada ~63% ga yetadi
  growSeconds: { type: Number, default: 60 },
  // Tozalangandan keyin tezroq qaytadi (~5 s da ko'rinadi)
  regrowSeconds: { type: Number, default: 18 },
  // Karta burchak radiusi (px) — qor burchakdan osilib turishi uchun
  radius: { type: Number, default: 20 }
})

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// Ko'rsatish / ko'rsatmaslikni chaqiruvchi hal qiladi (v-if: «Yangi yil rejimi»)
const enabled = !reducedMotion

const PAD = 6 // svg ichida karta chap chetigacha joy (qor chetdan biroz chiqadi)
const JUNIPER_RIGHT = -2 // shoxcha qutisi karta o'ng chetidan shuncha tashqarida
const JUNIPER_TOP = -JH * JSCALE + 20 // shoxcha qutisining yuqorisi (karta yuqori chetiga nisbatan)
const BLOW_MS = 850 // qor qatlami uchib ketishi
const SWAY_MS = 1650 // shoxcha va o'yinchoqlarning silkinishi (eng uzun animatsiya 1.6 s)
// O'yinchoq ranglari (yorug' → asosiy → soya)
const ORN_TONES = [
  { tone: 'red', light: '#ff9a9a', mid: '#d63a3a', dark: '#7a1520', rim: '#ff7b7b' },
  { tone: 'gold', light: '#fff4c4', mid: '#e3b341', dark: '#8a5d0c', rim: '#ffe08a' },
  { tone: 'blue', light: '#c2dcff', mid: '#3b82d6', dark: '#173f7a', rim: '#8fc0ff' }
]

const rootRef = ref(null)
const width = ref(0)
const grow = ref(0) // 0…1
const blowing = ref(false)
const swaying = ref(false)
const puffs = ref([])
const gusts = ref([])

const profile = createCapProfile()
const juniper = buildJuniper()
const top = computed(() => props.maxHeight + 4) // svg ichida karta yuqori cheti (y)

const shapeArgs = computed(() => ({
  profile,
  W: width.value,
  g: grow.value,
  maxH: props.maxHeight,
  T: top.value,
  pad: PAD,
  r: props.radius
}))
const capPath = computed(() => buildCapPath(shapeArgs.value))
const capHighlight = computed(() => buildCapHighlight(shapeArgs.value))
const sparkles = computed(() =>
  grow.value < 0.4
    ? []
    : profile.sparkles.map((s, i) => {
        const x = s.u * width.value
        return {
          id: i,
          x: PAD + x,
          y: top.value - capHeight(profile, x, width.value, grow.value, props.maxHeight) * s.k,
          d: s.d
        }
      })
)
// Karta qirrasi shoxcha qutisi koordinatalarida
const juniperClip = buildJuniperClip(
  JW + JUNIPER_RIGHT / JSCALE,
  -JUNIPER_TOP / JSCALE,
  props.radius / JSCALE
)
const juniperSnow = computed(() => juniper.snow.map((s) => s.d(grow.value)))

let startTime = performance.now()
// Sahifa ochilganda qor biroz bor (shox havoda osilib turmasin); tozalangandan keyin 0 dan boshlanadi
let growFrom = 0.4
let growTau = props.growSeconds
let growTimer = null
let resizeObserver = null
let blowTimer = null
let puffTimer = null
let swayTimer = null

// ---------- To'planish ----------
const tick = () => {
  if (blowing.value) return
  const sec = (performance.now() - startTime) / 1000
  grow.value = growFrom + (1 - growFrom) * (1 - Math.exp(-sec / growTau))
}

// ---------- Shamol ----------
const blow = () => {
  if (blowing.value || swaying.value) return
  const W = width.value
  const g = grow.value
  const stamp = Date.now()
  const list = []

  // Karta ustidagi qor — o'ngdan boshlab chapga uchadi (shamol o'ngdan)
  if (g > 0.05) {
    const n = Math.round(18 + 36 * g)
    for (let i = 0; i < n; i++) {
      const x = rand(0, W * 0.92)
      const big = Math.random() < 0.18
      list.push({
        id: `c${i}-${stamp}`,
        x,
        y: -capHeight(profile, x, W, g, props.maxHeight) * rand(0.15, 0.95),
        size: big ? rand(5, 8) : rand(2, 4.5),
        blur: big,
        dx: -rand(90, 260),
        up: -rand(6, 24),
        dy: rand(-6, 26),
        dur: rand(0.9, 1.6),
        delay: (x / (W || 1)) * -0.25 + 0.25 // o'ngdagilar birinchi
      })
    }
  }
  // Shoxchadagi qor
  if (g > 0.05) {
    juniper.snow.forEach((s, si) => {
      for (let i = 0; i < 4; i++) {
        list.push({
          id: `j${si}-${i}-${stamp}`,
          x: W - JUNIPER_RIGHT - JW * JSCALE + (s.x + rand(-s.rx, s.rx)) * JSCALE,
          y: JUNIPER_TOP + (s.y - rand(0, s.ry * 1.5)) * JSCALE,
          size: rand(2, 4.5),
          blur: false,
          dx: -rand(80, 200),
          up: -rand(8, 22),
          dy: rand(0, 30),
          dur: rand(0.9, 1.4),
          delay: rand(0, 0.12)
        })
      }
    })
  }
  puffs.value = list

  // Shamol chiziqlari — o'ngdan chapga o'tadi
  gusts.value = Array.from({ length: 4 }, (_, i) => {
    const y = rand(-44, 18)
    const bend = rand(-10, 10)
    return {
      id: `g${i}-${stamp}`,
      d: `M ${W + 30} ${y} C ${W * 0.6} ${y + bend}, ${W * 0.35} ${y - bend}, ${-50} ${y + rand(-8, 8)}`,
      delay: i * 0.09 + rand(0, 0.06),
      dur: rand(0.75, 1.05)
    }
  })

  blowing.value = true
  swaying.value = true
  clearTimeout(swayTimer)
  swayTimer = setTimeout(() => (swaying.value = false), SWAY_MS)
  clearTimeout(blowTimer)
  blowTimer = setTimeout(() => {
    grow.value = 0
    growFrom = 0
    growTau = props.regrowSeconds
    startTime = performance.now()
    blowing.value = false
  }, BLOW_MS)
  clearTimeout(puffTimer)
  puffTimer = setTimeout(() => {
    puffs.value = []
    gusts.value = []
  }, 2100)
}

onMounted(() => {
  if (!enabled) return
  resizeObserver = new ResizeObserver(() => (width.value = rootRef.value?.offsetWidth ?? 0))
  if (rootRef.value) {
    width.value = rootRef.value.offsetWidth
    resizeObserver.observe(rootRef.value)
  }
  tick()
  growTimer = setInterval(tick, 250)
})

onBeforeUnmount(() => {
  clearInterval(growTimer)
  clearTimeout(blowTimer)
  clearTimeout(puffTimer)
  clearTimeout(swayTimer)
  resizeObserver?.disconnect()
})
</script>

<template>
  <div v-if="enabled" ref="rootRef" class="snow-cap" aria-hidden="true">
    <!-- Kartaning ustidagi qor qatlami -->
    <svg
      class="snow-cap__layer"
      :class="{ 'is-blowing': blowing }"
      :width="width + PAD * 2"
      :height="top + radius"
      :style="{ left: -PAD + 'px', top: -top + 'px' }"
    >
      <defs>
        <linearGradient id="snowCapFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--snow-cap-top)" />
          <stop offset="1" stop-color="var(--snow-cap-bottom)" />
        </linearGradient>
      </defs>
      <path v-if="capPath" :d="capPath" fill="url(#snowCapFill)" />
      <path
        v-if="capHighlight"
        :d="capHighlight"
        fill="none"
        stroke="#ffffff"
        stroke-width="1.4"
        stroke-linecap="round"
        opacity="0.9"
      />
      <circle
        v-for="s in sparkles"
        :key="s.id"
        class="snow-cap__sparkle"
        :cx="s.x"
        :cy="s.y"
        r="0.9"
        fill="#ffffff"
        :style="{ animationDelay: s.d + 's' }"
      />
    </svg>

    <!-- Qor ichida yotgan archa shoxchasi — bosilsa shamol esadi -->
    <svg
      class="snow-cap__juniper"
      :class="{ 'is-swaying': swaying }"
      :width="JW * JSCALE"
      :height="JH * JSCALE"
      :viewBox="`0 0 ${JW} ${JH}`"
      :style="{ right: JUNIPER_RIGHT + 'px', top: JUNIPER_TOP + 'px' }"
      @click="blow"
    >
      <title>{{ t('loginPage.clearSnow') }}</title>
      <!-- Bosish maydoni (ingichka ignalar orasiga ham tushsin) -->
      <rect x="20" y="8" :width="JW - 20" :height="JH - 8" fill="transparent" />
      <defs>
        <clipPath id="snowJuniperClip">
          <path :d="juniperClip" clip-rule="evenodd" />
        </clipPath>
      </defs>
      <!-- Shox va ignalar — karta ortidagi qismi kesiladi (dum karta ostiga kirib ketadi) -->
      <g clip-path="url(#snowJuniperClip)">
        <path
          v-for="(s, i) in juniper.twigPaths"
          :key="'t' + i"
          :d="s.d"
          fill="none"
          stroke="#6b4a32"
          :stroke-width="s.w"
          stroke-linecap="round"
        />
        <path v-for="(d, i) in juniper.back" :key="'b' + i" :d="d" fill="#1c4a2e" />
        <path v-for="(d, i) in juniper.front" :key="'f' + i" :d="d" fill="#2f7342" />
        <path v-for="(d, i) in juniper.light" :key="'l' + i" :d="d" fill="#4f9a5e" />
      </g>
      <!-- Osilib turgan o'yinchoqlar — sekin tebranadi, shamolda chapga silkinadi -->
      <defs>
        <radialGradient v-for="o in ORN_TONES" :id="'snowOrn-' + o.tone" :key="o.tone" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" :stop-color="o.light" />
          <stop offset="0.55" :stop-color="o.mid" />
          <stop offset="1" :stop-color="o.dark" />
        </radialGradient>
      </defs>
      <g
        v-for="(o, i) in juniper.ornaments"
        :key="'o' + i"
        class="snow-cap__ornament"
        :style="{
          transformOrigin: `${o.x}px ${o.y}px`,
          animationDuration: swaying ? undefined : o.dur + 's',
          animationDelay: swaying ? i * 0.06 + 's' : o.delay + 's'
        }"
      >
        <line :x1="o.x" :y1="o.y" :x2="o.x" :y2="o.y + o.len - 1.2" stroke="#b9a57a" stroke-width="0.6" />
        <!-- Ilgak halqasi -->
        <circle :cx="o.x" :cy="o.y + o.len - 1.4" r="0.9" fill="none" stroke="#c9a54e" stroke-width="0.5" />
        <!-- Metall qalpoqcha (qirrali) -->
        <rect
          :x="o.x - o.r * 0.36"
          :y="o.y + o.len - 0.6"
          :width="o.r * 0.72"
          :height="o.r * 0.5"
          rx="0.5"
          fill="#d9b85c"
        />
        <path
          :d="`M ${o.x - o.r * 0.12} ${o.y + o.len - 0.4} v ${o.r * 0.46} M ${o.x + o.r * 0.12} ${o.y + o.len - 0.4} v ${o.r * 0.46}`"
          stroke="#a8862f"
          stroke-width="0.35"
        />
        <!-- Shar -->
        <circle :cx="o.x" :cy="o.y + o.len + o.r * 1.05" :r="o.r" :fill="`url(#snowOrn-${o.tone})`" />
        <!-- Pastki chetdagi yorug'lik (aks) -->
        <path
          :d="`M ${o.x - o.r * 0.62} ${o.y + o.len + o.r * 1.5} A ${o.r * 0.82} ${o.r * 0.82} 0 0 0 ${o.x + o.r * 0.62} ${o.y + o.len + o.r * 1.5}`"
          fill="none"
          :stroke="ORN_TONES.find((t) => t.tone === o.tone).rim"
          :stroke-width="o.r * 0.12"
          stroke-linecap="round"
          opacity="0.45"
        />
        <!-- Yaltiroq dog' -->
        <ellipse
          :cx="o.x - o.r * 0.36"
          :cy="o.y + o.len + o.r * 0.62"
          :rx="o.r * 0.3"
          :ry="o.r * 0.18"
          fill="#ffffff"
          opacity="0.85"
          :transform="`rotate(-35 ${o.x - o.r * 0.36} ${o.y + o.len + o.r * 0.62})`"
        />
        <circle :cx="o.x + o.r * 0.1" :cy="o.y + o.len + o.r * 0.45" :r="o.r * 0.07" fill="#ffffff" opacity="0.8" />
      </g>
      <!-- Shox ustidagi qor — umumiy qor bilan birga o'sadi -->
      <g class="snow-cap__juniper-snow" :class="{ 'is-blowing': blowing }">
        <path v-for="(d, i) in juniperSnow" v-show="d" :key="'w' + i" :d="d" fill="var(--snow-cap-top)" />
      </g>
    </svg>

    <!-- Shamol chiziqlari -->
    <svg v-if="gusts.length" class="snow-cap__gusts" :width="width" height="1">
      <path
        v-for="g in gusts"
        :key="g.id"
        class="snow-cap__gust"
        :d="g.d"
        pathLength="100"
        :style="{ animationDelay: g.delay + 's', animationDuration: g.dur + 's' }"
      />
    </svg>

    <!-- Uchib ketayotgan qor -->
    <span
      v-for="p in puffs"
      :key="p.id"
      class="snow-cap__puff"
      :class="{ 'is-soft': p.blur }"
      :style="{
        left: p.x + 'px',
        top: p.y + 'px',
        width: p.size + 'px',
        height: p.size + 'px',
        '--dx': p.dx + 'px',
        '--up': p.up + 'px',
        '--dy': p.dy + 'px',
        animationDuration: p.dur + 's',
        animationDelay: p.delay + 's'
      }"
    ></span>
  </div>
</template>

<style scoped>
.snow-cap {
  position: absolute;
  inset: 0;
  /* Karta ustida (aks holda karta osilgan qor, o'yinchoqlar va pastki shoxlarni yopib qo'yadi) */
  z-index: 3;
  pointer-events: none;
}

.snow-cap__layer {
  position: absolute;
  overflow: visible;
  filter: drop-shadow(0 1px 1.5px var(--snow-cap-shadow));
  transform-origin: 0% 100%;
}

/* Shamol: qor chapga surilib, qiyshayib, yupqalashib yo'qoladi */
.snow-cap__layer.is-blowing {
  animation: snow-cap-blow 0.85s cubic-bezier(0.5, 0, 0.9, 0.5) forwards;
}

.snow-cap__sparkle {
  animation: snow-cap-sparkle 3.2s ease-in-out infinite;
}

.snow-cap__juniper {
  position: absolute;
  overflow: visible;
  pointer-events: auto;
  cursor: pointer;
  /* Asosi (o'ng-past) atrofida egiladi */
  transform-origin: calc(100% - 10px) 70%;
  filter: drop-shadow(0 1px 1.2px rgba(0, 0, 0, 0.22));
}

.snow-cap__juniper:hover:not(.is-swaying) {
  animation: snow-juniper-wiggle 1.6s ease-in-out infinite;
}

.snow-cap__juniper.is-swaying {
  animation: snow-juniper-gust 1.3s ease-out;
}

.snow-cap__ornament {
  transform-box: view-box;
  animation-name: snow-orn-swing;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
}

/* Shamol: pastki uchi chapga uchadi (soat yo'nalishida), keyin tebranib tinchlanadi */
.snow-cap__juniper.is-swaying .snow-cap__ornament {
  animation: snow-orn-gust 1.6s ease-out both;
}

.snow-cap__juniper-snow.is-blowing {
  animation: snow-cap-blow-small 0.6s ease-in forwards;
}

.snow-cap__gusts {
  position: absolute;
  left: 0;
  top: 0;
  overflow: visible;
}

.snow-cap__gust {
  fill: none;
  stroke: var(--snow-wind);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-dasharray: 22 200;
  stroke-dashoffset: 22;
  opacity: 0;
  animation-name: snow-cap-gust;
  animation-timing-function: cubic-bezier(0.3, 0, 0.6, 1);
  animation-fill-mode: both;
}

.snow-cap__puff {
  position: absolute;
  border-radius: 50%;
  background: var(--snow-cap-top);
  box-shadow: 0 0 2px var(--snow-cap-shadow);
  opacity: 0;
  animation-name: snow-cap-puff;
  animation-timing-function: cubic-bezier(0.25, 0.6, 0.5, 1);
  animation-fill-mode: both;
}

.snow-cap__puff.is-soft {
  filter: blur(0.8px);
}

@keyframes snow-cap-blow {
  0% {
    transform: none;
    opacity: 1;
  }
  100% {
    transform: translateX(-90px) skewX(-20deg) scaleY(0.5);
    opacity: 0;
  }
}

@keyframes snow-cap-blow-small {
  100% {
    transform: translateX(-24px);
    opacity: 0;
  }
}

@keyframes snow-orn-swing {
  from {
    transform: rotate(-5deg);
  }
  to {
    transform: rotate(5deg);
  }
}

@keyframes snow-orn-gust {
  0% {
    transform: rotate(0deg);
  }
  20% {
    transform: rotate(32deg);
  }
  42% {
    transform: rotate(-14deg);
  }
  62% {
    transform: rotate(8deg);
  }
  80% {
    transform: rotate(-4deg);
  }
  100% {
    transform: rotate(0deg);
  }
}

@keyframes snow-cap-sparkle {
  0%,
  70%,
  100% {
    opacity: 0;
  }
  80% {
    opacity: 1;
  }
}

@keyframes snow-juniper-wiggle {
  0%,
  100% {
    transform: rotate(0deg);
  }
  50% {
    transform: rotate(1.5deg);
  }
}

/* Shamolda chapga egilib, prujinadek qaytadi */
@keyframes snow-juniper-gust {
  0% {
    transform: rotate(0deg);
  }
  18% {
    transform: rotate(7deg) skewX(-6deg);
  }
  40% {
    transform: rotate(5deg) skewX(-4deg);
  }
  58% {
    transform: rotate(-3deg);
  }
  74% {
    transform: rotate(1.5deg);
  }
  88% {
    transform: rotate(-0.6deg);
  }
  100% {
    transform: rotate(0deg);
  }
}

@keyframes snow-cap-gust {
  0% {
    stroke-dashoffset: 22;
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  80% {
    opacity: 0.8;
  }
  100% {
    stroke-dashoffset: -100;
    opacity: 0;
  }
}

/* Avval biroz yuqoriga ko'tarilib, keyin chapga va pastga uchadi */
@keyframes snow-cap-puff {
  0% {
    opacity: 0.95;
    transform: translate(0, 0) scale(1);
  }
  35% {
    opacity: 0.9;
    transform: translate(calc(var(--dx) * 0.35), var(--up)) scale(0.95);
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), var(--dy)) scale(0.5);
  }
}
</style>
