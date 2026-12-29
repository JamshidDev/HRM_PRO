<script setup>
// Yumaloq archa chambari — sidebar ochish/yopish tugmasiga TESHIGI bilan kiydirilgan (tugma teshikdan o'tadi).
// Tebranish nuqtasi — teshikning tepasi (chambar tugmaga ilinib turgandek). `swing` o'zgarganda (tugma bosilganda)
// kuchli tebranib, asta to'xtaydi; qolgan vaqtda juda sekin chayqaladi. Bosishlarga xalaqit bermaydi.
import { BOW, CX, CY, HOLE, R, WH, WW, buildWreath } from './wreathShapes.js'
import LightBulb from './LightBulb.vue'

const props = defineProps({
  // Har o'zgarishda bir marta tebranadi
  swing: { type: Number, default: 0 },
  // Tebranish yo'nalishi: 1 — avval chapga (sidebar ochilganda), -1 — avval o'ngga (yopilganda)
  direction: { type: Number, default: 1 },
  // Ekrandagi eni (px)
  size: { type: Number, default: 92 }
})

const w = buildWreath()
const swinging = ref(false)
let timer = 0

// Tebranish nuqtasi (teshik tepasi) — CSS transform-origin
const origin = `${(CX / WW) * 100}% ${((CY - HOLE) / WH) * 100}%`

const BAUBLE = {
  gold: { light: '#fff4c4', mid: '#e3b341', dark: '#8a5d0c' },
  red: { light: '#ff9a9a', mid: '#d63a3a', dark: '#7a1520' }
}

watch(
  () => props.swing,
  () => {
    swinging.value = false
    clearTimeout(timer)
    requestAnimationFrame(() => {
      swinging.value = true
      timer = setTimeout(() => (swinging.value = false), 2300)
    })
  }
)

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div
    class="door-wreath"
    :class="{ 'is-swinging': swinging }"
    :style="{ width: size + 'px', transformOrigin: origin, '--dir': direction }"
    aria-hidden="true"
  >
    <svg class="door-wreath__base" :viewBox="`0 0 ${WW} ${WH}`" :width="size" :height="(size * WH) / WW">
      <defs>
        <radialGradient id="dwBase" :cx="CX" :cy="CY" :r="R + 11" gradientUnits="userSpaceOnUse">
          <stop offset="0.55" stop-color="#0d2a1a" />
          <stop offset="0.8" stop-color="#143d26" />
          <stop offset="1" stop-color="#0d2a1a" />
        </radialGradient>
        <radialGradient id="dwBerry" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#ff8080" />
          <stop offset="0.55" stop-color="#cf1f2b" />
          <stop offset="1" stop-color="#6d0d14" />
        </radialGradient>
        <radialGradient v-for="(c, k) in BAUBLE" :id="'dwBall-' + k" :key="k" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" :stop-color="c.light" />
          <stop offset="0.55" :stop-color="c.mid" />
          <stop offset="1" :stop-color="c.dark" />
        </radialGradient>
        <linearGradient id="dwVelvet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d0344b" />
          <stop offset="0.6" stop-color="#9e1b30" />
          <stop offset="1" stop-color="#6a0f1f" />
        </linearGradient>
        <linearGradient id="dwKnot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#6a0f1f" />
          <stop offset="0.5" stop-color="#b8263d" />
          <stop offset="1" stop-color="#6a0f1f" />
        </linearGradient>
        <linearGradient id="dwCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#9a6436" />
          <stop offset="1" stop-color="#4f2c12" />
        </linearGradient>
      </defs>

      <!-- Halqa asosi (hajm beruvchi to'q soya) -->
      <circle :cx="CX" :cy="CY" :r="R" fill="none" stroke="url(#dwBase)" stroke-width="20" />

      <!-- Ignalar: to'q → o'rta → och -->
      <path :d="w.back" fill="#1b4a2f" />
      <ellipse
        v-for="(s, i) in w.sage"
        :key="'s' + i"
        :cx="s.x"
        :cy="s.y"
        :rx="s.rx"
        :ry="s.ry"
        :transform="`rotate(${s.a} ${s.x} ${s.y})`"
        fill="#93b19d"
        stroke="#6f8f7b"
        stroke-width="0.3"
      />
      <path :d="w.mid" fill="#2f6e45" />
      <path :d="w.light" fill="#5a9a66" />

      <!-- Qarag'ay qubbalari (qatorli tangachalar) -->
      <g v-for="(c, i) in w.cones" :key="'c' + i" :transform="`rotate(${c.a} ${c.x} ${c.y})`">
        <ellipse :cx="c.x" :cy="c.y" rx="3.6" ry="5.4" fill="url(#dwCone)" />
        <path
          v-for="k in 5"
          :key="k"
          :d="`M ${c.x - 3.4 + Math.abs(k - 3) * 0.5} ${c.y - 5 + k * 1.8} q ${3.4 - Math.abs(k - 3) * 0.5} 1.6 ${6.8 - Math.abs(k - 3)} 0`"
          fill="none"
          stroke="#3a1f0b"
          stroke-width="0.5"
        />
        <ellipse :cx="c.x - 1" :cy="c.y - 2.6" rx="1" ry="1.5" fill="#c08a52" opacity="0.6" />
      </g>

      <!-- Shamshod barglari va rezavorlar -->
      <path v-for="(d, i) in w.holly" :key="'h' + i" :d="d" fill="#16502c" stroke="#0c341c" stroke-width="0.35" />
      <circle v-for="(b, i) in w.berries" :key="'r' + i" :cx="b.x" :cy="b.y" :r="b.r" fill="url(#dwBerry)" />
      <circle
        v-for="(b, i) in w.berries"
        :key="'rs' + i"
        :cx="b.x - b.r * 0.35"
        :cy="b.y - b.r * 0.35"
        :r="b.r * 0.3"
        fill="#ffffff"
        opacity="0.7"
      />

      <!-- Kichik sharlar -->
      <g v-for="(b, i) in w.baubles" :key="'ba' + i">
        <rect :x="b.x - 1.4" :y="b.y - b.r - 1.6" width="2.8" height="2" rx="0.5" fill="#d9b85c" />
        <circle :cx="b.x" :cy="b.y" :r="b.r" :fill="`url(#dwBall-${b.tone})`" />
        <ellipse :cx="b.x - 1.4" :cy="b.y - 1.4" rx="1.2" ry="0.7" fill="#ffffff" opacity="0.85" :transform="`rotate(-35 ${b.x - 1.4} ${b.y - 1.4})`" />
      </g>

      <!-- Qor kukuni -->
      <circle v-for="(s, i) in w.snow" :key="'w' + i" :cx="s.x" :cy="s.y" :r="s.r" fill="#ffffff" :opacity="s.o" />

      <!-- Chiroqlar (simsiz) -->
      <LightBulb
        v-for="(l, i) in w.lights"
        :key="'li' + i"
        :x="l.x"
        :y="l.y"
        :angle="l.angle"
        :color="l.color"
        :scale="WW / size"
      />
    </svg>

    <!-- Yongan chiroqlar: ikki guruh navbat bilan miltillaydi -->
    <svg
      v-for="group in 2"
      :key="group"
      class="door-wreath__over lights-lit"
      :class="{ 'lights-lit--odd': group === 2 }"
      :viewBox="`0 0 ${WW} ${WH}`"
      :width="size"
      :height="(size * WH) / WW"
    >
      <LightBulb
        v-for="(l, i) in w.lights.filter((_, n) => n % 2 === group - 1)"
        :key="i"
        :x="l.x"
        :y="l.y"
        :angle="l.angle"
        :color="l.color"
        :scale="WW / size"
        lit
      />
    </svg>

    <svg class="door-wreath__over door-wreath__bow" :viewBox="`0 0 ${WW} ${WH}`" :width="size" :height="(size * WH) / WW">
      <!-- Baxmal bant: uchlar → halqalar → ichki soya → yaltiroq → tugun -->
      <path :d="BOW.tails" fill="url(#dwVelvet)" stroke="#5c0c1a" stroke-width="0.5" />
      <path :d="BOW.tailShine" fill="none" stroke="#e8586e" stroke-width="0.9" stroke-linecap="round" opacity="0.55" />
      <path :d="BOW.loops" fill="url(#dwVelvet)" stroke="#5c0c1a" stroke-width="0.6" />
      <path :d="BOW.inner" fill="#5e0b19" opacity="0.75" />
      <path :d="BOW.shine" fill="none" stroke="#ff9aaa" stroke-width="1.1" stroke-linecap="round" opacity="0.6" />
      <rect :x="BOW.knot.x" :y="BOW.knot.y" :width="BOW.knot.w" :height="BOW.knot.h" rx="3" fill="url(#dwKnot)" stroke="#5c0c1a" stroke-width="0.5" />
      <path
        :d="`M ${BOW.knot.x + 2.5} ${BOW.knot.y + 1.5} q -0.8 3.5 0 7 M ${BOW.knot.x + 7.5} ${BOW.knot.y + 1.5} q 0.8 3.5 0 7`"
        fill="none"
        stroke="#5c0c1a"
        stroke-width="0.5"
        opacity="0.7"
      />
      <path :d="`M ${BOW.knot.x + 4} ${BOW.knot.y + 2} v 5`" stroke="#f07a8c" stroke-width="0.9" stroke-linecap="round" opacity="0.6" />
    </svg>
  </div>
</template>

<style scoped>
.door-wreath {
  pointer-events: none;
  animation: door-wreath-idle 5s ease-in-out infinite;
}

/* Soya qimirlamaydigan qatlamlarda: chiroqlar miltillaganda qayta hisoblanmaydi */
.door-wreath__base,
.door-wreath__bow {
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3));
}

.door-wreath__over {
  position: absolute;
  inset: 0;
}

.door-wreath svg {
  display: block;
  overflow: visible;
}

/* Tugma bosilganda — kuchli tebranish, asta so'nadi */
.door-wreath.is-swinging {
  animation: door-wreath-swing 2.2s cubic-bezier(0.3, 0.6, 0.4, 1);
}

@keyframes door-wreath-idle {
  0%,
  100% {
    transform: rotate(-1deg);
  }
  50% {
    transform: rotate(1deg);
  }
}

@keyframes door-wreath-swing {
  0% {
    transform: rotate(0);
  }
  10% {
    transform: rotate(calc(12deg * var(--dir)));
  }
  27% {
    transform: rotate(calc(-9deg * var(--dir)));
  }
  44% {
    transform: rotate(calc(6deg * var(--dir)));
  }
  61% {
    transform: rotate(calc(-3.5deg * var(--dir)));
  }
  78% {
    transform: rotate(calc(1.6deg * var(--dir)));
  }
  100% {
    transform: rotate(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .door-wreath,
  .door-wreath.is-swinging {
    animation: none;
  }
}
</style>
