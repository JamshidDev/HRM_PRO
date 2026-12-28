<script setup>
  // Katta medal, lentasining tepasidan osilgandek harakatlanadi:
  // - `enter`: ochilganda tepadan tushib tebranadi va bir marta yaltiraydi (`delay` = navbat, ms);
  // - sichqoncha ustida kursor tomonga buriladi, yorug'lik kursor ortidan yuradi;
  // - bir marta bosilganda tebranadi;
  // - ikki marta bosilganda to'liq aylanadi (oldi, orqasi, yana oldi), keyin tebranib to'xtaydi.
  // `open3d`: bosilganda tebranmaydi, `open` hodisasi chiqadi (3D oyna ochiladi).
  // Yaltirash elektron hujjatlardagi ID karta (`IdRailWay.vue`) kabi.
  // Orqa tomoni rasmi (`<nom>Back.webp`) bo'lmasa, oddiy rasm bo'lib turadi.
  import MedalImage from './MedalImage.vue'

  const props = defineProps({
    medal: { type: Object, required: true },
    size: { type: Number, default: 72 },
    enter: { type: Boolean, default: false },
    delay: { type: Number, default: 0 },
    open3d: { type: Boolean, default: false }
  })
  const emit = defineEmits(['open'])

  const MAX_TILT = 22 // daraja

  const spinning = ref(false)
  // wait (rasm yuklanmoqda) | enter | settle | '' (tinch)
  const swing = ref(props.enter ? 'wait' : '')
  const tilt = ref(null)

  // Rasm yuklangach boshlanadi, aks holda bo'sh joy tebranib qolardi
  const onFrontReady = () => {
    if (swing.value === 'wait') swing.value = 'enter'
  }

  // `dblclick` o'rniga vaqt o'lchanadi: iPhone'da `dblclick` ishonchli emas.
  // Birinchi bosishda darrov tebranadi, shuning uchun ikkinchisini kutib turish sezilmaydi.
  const DOUBLE_MS = 350
  let lastClick = -Infinity

  const onClick = (e) => {
    if (props.open3d) return emit('open')
    // Harakat tugaguncha qayta boshlanmaydi (medal yarim yo'lda sakramasin)
    if (spinning.value || swing.value === 'wait') return
    const isDouble = e.timeStamp - lastClick < DOUBLE_MS
    lastClick = isDouble ? -Infinity : e.timeStamp
    // detail === 0: klaviatura (Enter / bo'sh joy), unda ikki marta bosish yo'q
    if (isDouble || e.detail === 0) spinning.value = true
    else if (!swing.value) swing.value = 'settle'
  }
  const onSpinEnd = () => {
    spinning.value = false
    swing.value = 'settle'
  }

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    const x = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1)
    const y = Math.min(Math.max((e.clientY - box.top) / box.height, 0), 1)
    tilt.value = {
      '--ry': `${((x - 0.5) * 2 * MAX_TILT).toFixed(1)}deg`,
      '--rx': `${((0.5 - y) * MAX_TILT).toFixed(1)}deg`,
      '--gx': `${(x * 100).toFixed(0)}%`,
      '--gy': `${(y * 100).toFixed(0)}%`
    }
  }
  const onLeave = () => {
    tilt.value = null
  }

  const maskOf = (url) => ({ '--medal-mask': `url("${url}")` })
</script>

<template>
  <button
    v-if="medal.image && medal.back"
    type="button"
    class="medal-flip"
    :aria-label="medal.name"
    @click.stop="onClick"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <span
      class="medal-flip__swing"
      :class="swing && `is-${swing}`"
      :style="{ '--enter-delay': `${delay}ms` }"
      @animationend.self="swing = ''"
    >
      <span class="medal-flip__tilt" :class="tilt && 'is-following'" :style="tilt">
        <span class="medal-flip__inner" :class="spinning && 'is-spinning'" @animationend.self="onSpinEnd">
          <span class="medal-flip__side" @load.capture="onFrontReady" @error.capture="onFrontReady">
            <MedalImage :medal="medal" :size="size" />
            <span class="medal-flip__light" :class="tilt && !spinning && 'is-on'" :style="maskOf(medal.image)" />
            <span
              v-if="spinning || swing === 'enter'"
              :key="spinning ? 'spin' : 'enter'"
              class="medal-flip__shine"
              :class="!spinning && 'is-once'"
              :style="maskOf(medal.image)"
            />
          </span>
          <span class="medal-flip__side medal-flip__back">
            <img :src="medal.back" alt="" />
            <span v-if="spinning" class="medal-flip__shine" :style="maskOf(medal.back)" />
          </span>
        </span>
      </span>
    </span>
  </button>
  <MedalImage v-else :medal="medal" :size="size" />
</template>

<style scoped>
  .medal-flip {
    display: block;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    perspective: 600px;
    user-select: none;
    /* Telefonda ikki marta bosish sahifani kattalashtirmasin */
    touch-action: manipulation;
  }
  .medal-flip:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
    border-radius: 8px;
  }
  .medal-flip__inner {
    display: block;
    position: relative;
    transform-style: preserve-3d;
  }
  .medal-flip__inner.is-spinning {
    animation: medal-spin 1.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  /* Lentaning tepasidan osilib turadi */
  .medal-flip__swing {
    display: block;
    transform-style: preserve-3d;
    transform-origin: 50% 0;
  }
  .medal-flip__swing.is-wait {
    opacity: 0;
  }
  .medal-flip__swing.is-enter {
    animation: medal-enter 1.3s ease-in-out var(--enter-delay) backwards;
  }
  .medal-flip__swing.is-settle {
    animation: medal-settle 1.1s ease-in-out;
  }
  /* Kursor ketganda sekinroq joyiga qaytadi */
  .medal-flip__tilt {
    display: block;
    transform-style: preserve-3d;
    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
    transition: transform 0.5s ease-out;
  }
  .medal-flip__tilt.is-following {
    transition-duration: 0.12s;
  }
  .medal-flip__side {
    display: block;
    position: relative;
    backface-visibility: hidden;
  }
  .medal-flip__back {
    position: absolute;
    inset: 0;
    transform: rotateY(180deg);
  }
  .medal-flip__back img {
    display: block;
    width: 100%;
    height: 100%;
    max-width: none;
  }
  /* Kursor ortidan yuradigan yorug'lik: metall kabi yarqiraydi */
  .medal-flip__light {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    background: radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgb(255 255 255 / 0.5), transparent 60%);
    mix-blend-mode: overlay;
    mask: var(--medal-mask) center / 100% 100% no-repeat;
    transition: opacity 0.3s ease;
  }
  .medal-flip__light.is-on {
    opacity: 1;
  }
  /* Yaltirash faqat medal shakli ichida ko'rinadi (rasmning o'zi niqob) */
  .medal-flip__shine {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(115deg, transparent 35%, rgb(255 255 255 / 0.75) 50%, transparent 65%) no-repeat;
    background-size: 250% 100%;
    mask: var(--medal-mask) center / 100% 100% no-repeat;
    /* Ikki marta: orqasiga va oldiga aylanishda */
    animation: medal-shine 0.6s ease-in-out 2 both;
  }
  .medal-flip__shine.is-once {
    animation: medal-shine 0.7s ease-in-out calc(var(--enter-delay) + 0.45s) both;
  }
  @keyframes medal-enter {
    0% {
      opacity: 0;
      transform: translateY(-16px) rotate(0deg);
    }
    28% {
      opacity: 1;
      transform: translateY(0) rotate(7deg);
    }
    50% {
      transform: rotate(-5deg);
    }
    70% {
      transform: rotate(3deg);
    }
    86% {
      transform: rotate(-1.5deg);
    }
    100% {
      transform: rotate(0deg);
    }
  }
  @keyframes medal-settle {
    0% {
      transform: rotate(0deg);
    }
    20% {
      transform: rotate(6deg);
    }
    44% {
      transform: rotate(-4deg);
    }
    66% {
      transform: rotate(2.2deg);
    }
    84% {
      transform: rotate(-1deg);
    }
    100% {
      transform: rotate(0deg);
    }
  }
  @keyframes medal-spin {
    0% {
      transform: rotateY(0deg);
    }
    46%,
    52% {
      transform: rotateY(180deg);
    }
    100% {
      transform: rotateY(360deg);
    }
  }
  @keyframes medal-shine {
    from {
      background-position: 120% 0;
    }
    to {
      background-position: -20% 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    /* Aylanmasdan: orqasi ko'rinadi va oldiga qaytadi */
    .medal-flip__inner.is-spinning {
      animation-timing-function: step-end;
    }
    .medal-flip__swing.is-enter,
    .medal-flip__swing.is-settle {
      animation: none;
    }
    .medal-flip__tilt {
      transform: none;
      transition: none;
    }
    .medal-flip__light,
    .medal-flip__shine {
      display: none;
    }
  }
</style>
