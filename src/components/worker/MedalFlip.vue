<script setup>
  // Katta medal: ustiga borilganda ozgina qiyshayadi, bosilganda to'liq aylanadi: oldi, orqasi (bir oz to'xtaydi), yana oldi.
  // Aylanishda ustidan yaltirash o'tadi (elektron hujjatlardagi ID karta `IdRailWay.vue` kabi).
  // Orqa tomoni rasmi (`<nom>Back.webp`) bo'lmasa, oddiy rasm bo'lib turadi.
  import MedalImage from './MedalImage.vue'

  defineProps({
    medal: { type: Object, required: true },
    size: { type: Number, default: 72 }
  })

  const spinning = ref(false)

  // Aylanib bo'lguncha qayta bosish hisobga olinmaydi (medal yarim yo'lda sakramasin)
  const spin = () => {
    spinning.value = true
  }

  const maskOf = (url) => ({ '--medal-mask': `url("${url}")` })
</script>

<template>
  <button
    v-if="medal.image && medal.back"
    type="button"
    class="medal-flip"
    :aria-label="medal.name"
    @click.stop="spin"
  >
    <span class="medal-flip__tilt">
      <span
        class="medal-flip__inner"
        :class="spinning && 'is-spinning'"
        @animationend.self="spinning = false"
      >
        <span class="medal-flip__side">
          <MedalImage :medal="medal" :size="size" />
          <span v-if="spinning" class="medal-flip__shine" :style="maskOf(medal.image)" />
        </span>
        <span class="medal-flip__side medal-flip__back">
          <img :src="medal.back" alt="" />
          <span v-if="spinning" class="medal-flip__shine" :style="maskOf(medal.back)" />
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
  .medal-flip__tilt {
    display: block;
    transform-style: preserve-3d;
    transition: transform 0.3s ease;
  }
  @media (hover: hover) {
    .medal-flip:hover .medal-flip__tilt {
      transform: rotateY(-16deg) scale(1.04);
    }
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
    .medal-flip__tilt {
      transition: none;
    }
    .medal-flip__shine {
      display: none;
    }
  }
</style>
