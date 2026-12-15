<script setup>
  /**
   * Logotip (bosh sahifa sarlavhasi, login sahifasi): vaqti-vaqti bilan tanga kabi 3D aylanadi — oldin biroz orqaga «siltanadi»,
   * aylanib, ozgina chayqalib joyiga tushadi; ostida soyasi kichrayadi. Oxirida yaltirash
   * va atrofida oq uchqunlar (orqadagi ko'k nur sinab ko'rildi — yoqmadi, olib tashlandi). Sichqoncha ustiga kelganda yoki bosilganda ham aylanadi.
   * Yangi yil rejimida tepasida Qorbobo qalpoqchasi — u aylanmaydi, har aylanishda sakrab tushadi.
   * Tinch holatda — oddiy rasm, hech qanday transform yo'q (logoda shaffof joylar bor, 3D qatlamlar uni xira qilardi).
   * OS «harakatni kamaytirish» yoqilgan bo'lsa — animatsiya yo'q.
   */
  import { useAppStore } from '@/store/modules/index.js'

  // Asosiy chizma 48×44 px uchun (qalpoq, uchqunlar, qor — hammasi shu o'lchamda); boshqa balandlikda butunicha
  // kattalashtiriladi (bosh sahifa 44, login 80). `zoom` — `transform: scale` emas: scale'da brauzer 3D aylanishni
  // 48px da chizib cho'zadi (xira), zoom esa haqiqiy o'lchamda chizadi.
  const props = defineProps({
    height: { type: Number, default: 44 }
  })
  const BASE_W = 48
  const BASE_H = 44
  const k = computed(() => props.height / BASE_H)

  const appStore = useAppStore()
  // Qalpoqcha faqat «Mavsumiy bezaklar → Yangi yil» yoqilganda
  const showHat = computed(() => appStore.newYearOn)
  const LOGO = '/logo-new.png'
  const FLIP_MS = 1800
  // Uchqunlar: joyi (logo qutisiga nisbatan, px), o'lchami va kechikishi (s)
  const SPARKS = [
    { x: -6, y: 4, s: 9, d: 0.95 },
    { x: 46, y: -2, s: 11, d: 1.05 },
    { x: 50, y: 30, s: 8, d: 1.2 },
    { x: -2, y: 36, s: 7, d: 1.3 }
  ]
  // Qalpoqcha qo'nganda hoshiyadan to'kiladigan qor: x (px), yon tomonga siljish, o'lcham, kechikish
  const SNOW = [
    { x: 3, y: 23, dx: -4, s: 2.5, d: 1.4 },
    { x: 12, y: 19, dx: -1, s: 2, d: 1.46 },
    { x: 22, y: 16, dx: 2, s: 3, d: 1.42 },
    { x: 32, y: 15, dx: -2, s: 2, d: 1.5 },
    { x: 41, y: 16, dx: 4, s: 2.5, d: 1.44 }
  ]

  const flipping = ref(false)
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  let timer = null
  let stopTimer = null

  const flip = () => {
    if (reduceMotion || flipping.value) return
    flipping.value = true
    clearTimeout(stopTimer)
    stopTimer = setTimeout(() => (flipping.value = false), FLIP_MS)
  }

  // Keyingi aylanish 7–11 soniyada (bir xil ritm zeriktirmasin)
  const schedule = (delay) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      // Yashirin tabda aylantirib o'tirmaymiz
      if (!document.hidden) flip()
      schedule(7000 + Math.random() * 4000)
    }, delay)
  }

  onMounted(() => {
    if (!reduceMotion) schedule(2500)
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    clearTimeout(stopTimer)
  })
</script>

<template>
  <!-- Tashqi quti — joy egallaydi; ichki 48×44 chizma scale bilan kattalashtiriladi -->
  <div class="flip-logo" :style="{ width: `${BASE_W * k}px`, height: `${BASE_H * k}px` }">
    <div
      class="home-logo"
      :class="{ 'is-flipping': flipping }"
      :style="k === 1 ? undefined : { zoom: k }"
      aria-hidden="true"
      @mouseenter="flip"
      @click="flip"
    >
      <!-- Pastdagi soya — faqat aylanish paytida -->
      <span class="home-logo__shadow" />

      <div class="home-logo__coin">
        <div class="home-logo__face home-logo__face--front">
          <img :src="LOGO" alt="" class="home-logo__img" />
          <span class="home-logo__shine" :style="{ '--logo-mask': `url(${LOGO})` }" />
        </div>
        <!-- Orqa yuz: o'zi ham 180° burilgan — orqadan qaraganda logo to'g'ri o'qiladi -->
        <div v-if="flipping" class="home-logo__face home-logo__face--back">
          <img :src="LOGO" alt="" class="home-logo__img" />
        </div>
      </div>

      <!-- Uchqunlar (4 qirrali yulduzcha) -->
      <template v-if="flipping">
        <svg
          v-for="(sp, i) in SPARKS"
          :key="i"
          class="home-logo__spark"
          viewBox="0 0 10 10"
          :style="{
            left: `${sp.x}px`,
            top: `${sp.y}px`,
            width: `${sp.s}px`,
            height: `${sp.s}px`,
            animationDelay: `${sp.d}s`
          }"
        >
          <path d="M5 0 C5.5 3.6 6.4 4.5 10 5 C6.4 5.5 5.5 6.4 5 10 C4.5 6.4 3.6 5.5 0 5 C3.6 4.5 4.5 3.6 5 0 Z" />
        </svg>
      </template>

      <!-- Qorbobo qalpoqchasi: faqat Yangi yil rejimida -->
      <template v-if="showHat">
        <!-- Shakl logoning haqiqiy tepa chizig'iga moslab chizilgan: chapda logo yoyi pastgacha tushadi (y 12–21px),
           shuning uchun hoshiya chapda pastroq, o'ngda balandroq — qiyshiq kiyilgandek, logo hech qayerdan chiqib turmaydi -->
        <svg class="home-logo__hat" viewBox="0 0 64 40" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="homeLogoHatRed" x1="6" y1="2" x2="58" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#ff6b5e" />
              <stop offset="0.5" stop-color="#ec2a2f" />
              <stop offset="1" stop-color="#b3161d" />
            </linearGradient>
            <!-- Baxmal: chetlari qorong'iroq -->
            <radialGradient id="homeLogoHatVelvet" cx="0.42" cy="0.5" r="0.62">
              <stop offset="0.6" stop-color="#000" stop-opacity="0" />
              <stop offset="1" stop-color="#5a0a10" stop-opacity="0.3" />
            </radialGradient>
            <linearGradient id="homeLogoHatFur" x1="0" y1="18" x2="0" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#ffffff" />
              <stop offset="1" stop-color="#d6e0ec" />
            </linearGradient>
            <!-- Hoshiya ostidagi soya — qalpoqcha logoga tegib turgandek -->
            <filter id="homeLogoHatShadow" x="-10%" y="-50%" width="120%" height="200%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
            <clipPath id="homeLogoHatTailClip">
              <rect x="55" y="4" width="14" height="14" />
            </clipPath>
            <radialGradient id="homeLogoHatPom" cx="0.36" cy="0.3" r="0.8">
              <stop offset="0" stop-color="#ffffff" />
              <stop offset="1" stop-color="#cdd9e8" />
            </radialGradient>
          </defs>

          <!-- Qalpoq tanasi: ingichkalashib boruvchi konus, cho'qqidan keyin dumi o'ngga qayrilib pastga osiladi
             (dum ostida bo'shliq bor — haqiqiy Qorbobo qalpog'i shakli) -->
          <path d="M5 30 C6 17 15 5 29 2 C41 -0.6 53 1.6 58.6 6.4 C61.8 9.2 63.4 12 62.8 14.6 C62 16.4 58.4 16.2 57 14 C55 11.8 51.6 10.8 48.4 11.2 C46.4 11.5 45.2 12.6 45.8 14.4 C46.8 17.4 48.6 20 49.6 23 Q26 15.5 5 30 Z" fill="url(#homeLogoHatRed)" />
          <path d="M5 30 C6 17 15 5 29 2 C41 -0.6 53 1.6 58.6 6.4 C61.8 9.2 63.4 12 62.8 14.6 C62 16.4 58.4 16.2 57 14 C55 11.8 51.6 10.8 48.4 11.2 C46.4 11.5 45.2 12.6 45.8 14.4 C46.8 17.4 48.6 20 49.6 23 Q26 15.5 5 30 Z" fill="url(#homeLogoHatVelvet)" />
          <!-- Dumning ichki tomoni (soya) va konusdagi burma -->
          <path
            d="M57 14 C55 11.8 51.6 10.8 48.4 11.2 C46.4 11.5 45.2 12.6 45.8 14.4"
            fill="none"
            stroke="#5e0910"
            stroke-width="1.6"
            stroke-linecap="round"
            opacity=".32"
          />
          <path d="M30 6.5 C24 10 19.6 15.4 17.6 22" fill="none" stroke="#7d0c13" stroke-width="1.1" opacity=".22" />
          <!-- Yorug' chiziq: chap qirra, cho'qqi va dum ustidan -->
          <path
            d="M11 22 C13.5 12 20 5.6 29 3.6 C38 1.8 47 3.4 53.6 7.8 C56 9.4 57.8 11.2 58.8 13"
            fill="none"
            stroke="#ffffff"
            stroke-width="1.7"
            stroke-linecap="round"
            opacity=".38"
          />

          <!-- Soya, keyin mo'ynali hoshiya (yoy bo'ylab, yumshoq to'lqinli chet) -->
          <path
            d="M6 37.5 Q26 23.5 56 29.5"
            fill="none"
            stroke="#0b2a66"
            stroke-width="5"
            stroke-linecap="round"
            opacity=".35"
            filter="url(#homeLogoHatShadow)"
          />
          <path d="M5 33 Q26 19 56 25" fill="none" stroke="url(#homeLogoHatFur)" stroke-width="11" stroke-linecap="round" />
          <g fill="url(#homeLogoHatFur)">
            <circle cx="5" cy="33.4" r="5.2" />
            <circle cx="13.6" cy="28.6" r="6" />
            <circle cx="23.2" cy="25.4" r="6" />
            <circle cx="33.6" cy="23.8" r="6" />
            <circle cx="44.6" cy="23.8" r="6" />
            <circle cx="55.4" cy="25.4" r="5.2" />
            <circle cx="9" cy="27.4" r="3" />
            <circle cx="28" cy="20" r="3" />
            <circle cx="49.6" cy="19.8" r="2.8" />
          </g>
          <!-- Mo'yna tuklari -->
          <g fill="#b8c7da" opacity=".7">
            <circle cx="8.4" cy="34" r=".85" />
            <circle cx="16.4" cy="30.4" r=".8" />
            <circle cx="21" cy="28.6" r=".85" />
            <circle cx="30.6" cy="26.2" r=".8" />
            <circle cx="38.6" cy="26.6" r=".85" />
            <circle cx="46.4" cy="25.4" r=".8" />
            <circle cx="52.4" cy="27.8" r=".85" />
          </g>

          <!-- Dum uchi mo'yna ustidan osilib tursin: tananing faqat o'ng chekkasi qayta chiziladi -->
          <g clip-path="url(#homeLogoHatTailClip)">
            <path d="M5 30 C6 17 15 5 29 2 C41 -0.6 53 1.6 58.6 6.4 C61.8 9.2 63.4 12 62.8 14.6 C62 16.4 58.4 16.2 57 14 C55 11.8 51.6 10.8 48.4 11.2 C46.4 11.5 45.2 12.6 45.8 14.4 C46.8 17.4 48.6 20 49.6 23 Q26 15.5 5 30 Z" fill="url(#homeLogoHatRed)" />
            <path d="M5 30 C6 17 15 5 29 2 C41 -0.6 53 1.6 58.6 6.4 C61.8 9.2 63.4 12 62.8 14.6 C62 16.4 58.4 16.2 57 14 C55 11.8 51.6 10.8 48.4 11.2 C46.4 11.5 45.2 12.6 45.8 14.4 C46.8 17.4 48.6 20 49.6 23 Q26 15.5 5 30 Z" fill="url(#homeLogoHatVelvet)" />
            <path
              d="M57 14 C55 11.8 51.6 10.8 48.4 11.2"
              fill="none"
              stroke="#5e0910"
              stroke-width="1.6"
              stroke-linecap="round"
              opacity=".32"
            />
          </g>

          <!-- Popuk: dum uchida osilib turadi — doim sekin tebranadi, aylanishda kuchliroq -->
          <g class="home-logo__pom">
            <g fill="url(#homeLogoHatPom)">
              <circle cx="60.6" cy="17.4" r="4.6" />
              <circle cx="57.8" cy="15.6" r="2.1" />
              <circle cx="63.4" cy="15.4" r="2" />
              <circle cx="63.2" cy="20" r="2" />
              <circle cx="58" cy="19.8" r="1.9" />
            </g>
            <circle cx="59.2" cy="16" r="1.3" fill="#ffffff" />
          </g>
        </svg>

        <!-- Qalpoqcha qo'nganda to'kiladigan qor zarralari -->
        <template v-if="flipping">
          <span
            v-for="(f, i) in SNOW"
            :key="i"
            class="home-logo__snow"
            :style="{ left: `${f.x}px`, '--y': `${f.y}px`, '--dx': `${f.dx}px`, animationDelay: `${f.d}s`, width: `${f.s}px`, height: `${f.s}px` }"
          />
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped>
  .flip-logo {
    position: relative;
    flex-shrink: 0;
  }

  .home-logo {
    position: relative;
    width: 48px;
    height: 44px;
    flex-shrink: 0;
    perspective: 260px;
    cursor: pointer;
  }

  .home-logo__coin {
    position: absolute;
    inset: 0;
  }

  /* 3D faqat aylanish paytida — tinch holatda rasm o'z holicha tiniq qoladi */
  .is-flipping .home-logo__coin {
    transform-style: preserve-3d;
    animation: home-logo-flip 1.8s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .home-logo__face {
    position: absolute;
    inset: 0;
  }

  .home-logo__face--front {
    backface-visibility: hidden;
  }

  .home-logo__face--back {
    transform: rotateY(180deg);
    backface-visibility: hidden;
  }

  .home-logo__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  /* Yaltirash: logo shaklida kesilgan oq yo'l, joyiga tushayotganda chapdan o'ngga o'tadi */
  .home-logo__shine {
    position: absolute;
    inset: 0;
    background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / 0.85) 50%, transparent 65%) no-repeat;
    background-size: 250% 100%;
    background-position: 150% 0;
    mask: var(--logo-mask) center / contain no-repeat;
    -webkit-mask: var(--logo-mask) center / contain no-repeat;
    opacity: 0;
    pointer-events: none;
  }

  .is-flipping .home-logo__shine {
    animation: home-logo-shine 1.8s ease-in-out;
  }


  /* Pastdagi soya: tanga chetiga burilganda torayadi */
  .home-logo__shadow {
    position: absolute;
    left: 8px;
    right: 8px;
    bottom: -5px;
    height: 5px;
    border-radius: 50%;
    background: radial-gradient(ellipse, rgb(15 40 90 / 0.3), transparent 70%);
    opacity: 0;
    pointer-events: none;
  }

  .is-flipping .home-logo__shadow {
    animation: home-logo-shadow 1.8s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .home-logo__spark {
    position: absolute;
    fill: #ffffff;
    /* Ko'k emas — yumshoq oq yorug'lik */
    filter: drop-shadow(0 0 1.5px rgb(255 255 255)) drop-shadow(0 1px 2px rgb(15 40 90 / 0.25));
    transform: scale(0);
    opacity: 0;
    pointer-events: none;
    animation: home-logo-spark 0.7s ease-out forwards;
  }

  .home-logo__hat {
    /* «Kiyilgan»: hoshiya logoning chap yoyidan (x 0, y 12–21px) o'ng chetigacha qoplaydi, qizil qism tepasini yopadi.
       viewBox 64×40 → 56×37.5 px (bo'yiga biroz cho'zilgan: Qorbobo qalpog'i baland konus bo'lishi kerak).
       Cho'qqi −11px da — sahifa tepasida 12px joy bor (`.home-page` overflow: hidden, p-3). */
    position: absolute;
    left: -3px;
    top: -12px;
    width: 56px;
    height: 37.5px;
    transform-origin: 45% 80%;
    filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.2));
    overflow: visible;
    pointer-events: none;
    z-index: 1;
  }

  .is-flipping .home-logo__hat {
    animation: home-logo-hat 1.8s ease-in-out;
  }

  /* Popuk: doim sekin tebranadi (uch qismi osilib turgandek) */
  .home-logo__pom {
    transform-box: fill-box;
    transform-origin: 50% 0%;
    animation: home-logo-pom 3.2s ease-in-out infinite;
  }

  .is-flipping .home-logo__pom {
    animation: home-logo-pom-flip 1.8s ease-in-out;
  }

  .home-logo__snow {
    position: absolute;
    top: var(--y);
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 1px rgb(15 40 90 / 0.35);
    opacity: 0;
    pointer-events: none;
    animation: home-logo-snow 0.9s ease-in forwards;
  }

  @keyframes home-logo-pom {
    0%,
    100% {
      transform: rotate(-5deg);
    }
    50% {
      transform: rotate(5deg);
    }
  }

  @keyframes home-logo-pom-flip {
    0% {
      transform: rotate(0deg);
    }
    30% {
      transform: rotate(-26deg);
    }
    60% {
      transform: rotate(18deg);
    }
    80% {
      transform: rotate(-12deg);
    }
    92% {
      transform: rotate(5deg);
    }
    100% {
      transform: rotate(-5deg);
    }
  }

  @keyframes home-logo-snow {
    0% {
      opacity: 0;
      transform: translate(0, 0);
    }
    15% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translate(var(--dx), 22px);
    }
  }

  /* Siltanish → aylanish (ozgina yuqoridan qaraladi) → chayqalib joyiga tushish */
  /* Siltanish → aylanish (ozgina yuqoridan qaraladi) → chayqalib joyiga tushish.
     filter (brightness / blur) YO'Q: 3D aylanayotgan elementga filter qo'yilsa brauzer uni past sifatda chizadi — xira
     ko'rinardi. Kattalashish ham kichik (1.08): rasm cho'zilib xiralashmasin. */
  @keyframes home-logo-flip {
    0% {
      transform: rotateY(0deg) rotateX(0deg) scale(1);
    }
    12% {
      transform: rotateY(-22deg) rotateX(8deg) scale(0.97);
    }
    30% {
      transform: rotateY(90deg) rotateX(-6deg) scale(1.05);
    }
    48% {
      transform: rotateY(200deg) rotateX(-8deg) scale(1.08);
    }
    64% {
      transform: rotateY(270deg) rotateX(-4deg) scale(1.05);
    }
    80% {
      transform: rotateY(378deg) rotateX(3deg) scale(1.01);
    }
    90% {
      transform: rotateY(354deg) rotateX(0deg) scale(1);
    }
    100% {
      transform: rotateY(360deg) rotateX(0deg) scale(1);
    }
  }

  @keyframes home-logo-shine {
    0%,
    72% {
      opacity: 0;
      background-position: 150% 0;
    }
    82% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      background-position: -50% 0;
    }
  }


  @keyframes home-logo-shadow {
    0%,
    100% {
      opacity: 0;
      transform: scaleX(1);
    }
    15% {
      opacity: 1;
      transform: scaleX(1);
    }
    30%,
    64% {
      opacity: 0.7;
      transform: scaleX(0.35);
    }
    48% {
      opacity: 1;
      transform: scaleX(1.1);
    }
    85% {
      opacity: 0.8;
      transform: scaleX(1);
    }
  }

  @keyframes home-logo-spark {
    0% {
      opacity: 0;
      transform: scale(0) rotate(0deg);
    }
    40% {
      opacity: 1;
      transform: scale(1.2) rotate(45deg);
    }
    100% {
      opacity: 0;
      transform: scale(0.4) rotate(90deg);
    }
  }

  /* Qalpoqcha: siltanishda sakraydi, aylanish oxirida qo'nib, biroz chayqaladi */
  @keyframes home-logo-hat {
    0% {
      transform: translateY(0) rotate(0deg);
    }
    14% {
      transform: translateY(2px) rotate(2deg);
    }
    32% {
      transform: translateY(-1px) rotate(-8deg);
    }
    60% {
      transform: translateY(-1px) rotate(6deg);
    }
    80% {
      transform: translateY(0) rotate(-4deg);
    }
    90% {
      transform: translateY(0) rotate(2deg);
    }
    100% {
      transform: translateY(0) rotate(0deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .is-flipping .home-logo__coin,
    .is-flipping .home-logo__shine,
    .is-flipping .home-logo__shadow,
    .is-flipping .home-logo__hat,
    .home-logo__pom,
    .home-logo__snow,
    .home-logo__spark {
      animation: none;
    }
  }
</style>
