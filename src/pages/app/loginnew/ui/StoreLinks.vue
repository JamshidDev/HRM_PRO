<script setup>
  import playMarketSvg from '@/assets/images/svg/playMarket.svg?url'
  import { useQrCode } from '@/composables/useQrCode.js'

  // qr — kompyuterda telefon kamerasi bilan skanerlash uchun har do'konning o'z QR kodi.
  const props = defineProps({
    qr: { type: Boolean, default: false }
  })

  const stores = [
    {
      key: 'apple',
      name: 'App Store',
      url: 'https://apps.apple.com/us/app/hr-rail/id6759365016'
    },
    {
      key: 'google',
      name: 'Google Play',
      url: 'https://play.google.com/store/apps/details?id=hrms.railway.uz'
    }
  ].map((s) => ({ ...s, image: props.qr ? useQrCode(s.url, { size: 256, errorCorrectionLevel: 'L' }).qrDataUrl : ref('') }))

  // 3D og'ish: karta kursor tomonga buriladi, yaltirash ham kursorga ergashadi.
  const MAX_TILT = 12
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const onTilt = (e) => {
    if (still || e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    const y = (e.clientY - box.top) / box.height
    const style = e.currentTarget.style
    style.setProperty('--ry', `${(x - 0.5) * 2 * MAX_TILT}deg`)
    style.setProperty('--rx', `${(0.5 - y) * 2 * MAX_TILT}deg`)
    style.setProperty('--gx', `${x * 100}%`)
    style.setProperty('--gy', `${y * 100}%`)
  }
  const onTiltEnd = (e) => {
    ;['--rx', '--ry'].forEach((k) => e.currentTarget.style.removeProperty(k))
  }
</script>

<template>
  <div class="grid grid-cols-2 gap-4" :class="qr ? 'pb-1.5' : 'pb-5'">
    <!-- Hodisalar qimirlamaydigan o'ramada: karta og'ganda kursor ostidan chiqib titramaydi -->
    <div v-for="s in stores" :key="s.key" class="store-scene" @pointermove="onTilt" @pointerleave="onTiltEnd">
      <a
        :href="s.url"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="`${$t('content.downloadApp')}: ${s.name}`"
        class="store-card relative flex items-center rounded-2xl text-left"
        :class="qr ? 'gap-3 p-2 pr-4' : 'gap-2.5 px-3 py-2.5 justify-center'"
      >
        <span v-if="qr" class="store-card__qr shrink-0 rounded-lg bg-white p-1.5">
          <img v-if="s.image.value" :src="s.image.value" :alt="`${s.name} QR`" class="block h-full w-full" />
        </span>
        <span class="store-card__info flex min-w-0" :class="qr ? 'flex-col items-start gap-1.5' : 'items-center gap-2.5'">
          <svg v-if="s.key === 'apple'" class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path
              d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
            />
          </svg>
          <img v-else class="h-5 w-5 shrink-0 object-contain" :src="playMarketSvg" alt="" />
          <span class="whitespace-nowrap text-[13px] font-semibold leading-tight">{{ s.name }}</span>
        </span>
        <span class="store-card__glare absolute inset-0 rounded-2xl" aria-hidden="true"></span>
      </a>
    </div>
  </div>
</template>

<style scoped>
  .store-scene {
    perspective: 700px;
  }

  .store-card {
    --edge: color-mix(in srgb, var(--login-link) 22%, var(--login-form-border));
    height: 100%;
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--login-link) 4%, var(--login-form-bg)),
      color-mix(in srgb, var(--login-link) 12%, var(--login-form-bg))
    );
    border: 1px solid var(--edge);
    color: var(--login-ink);
    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
    transform-style: preserve-3d;
    /* yuqori yorug' qirra, karta qalinligi va yerdagi soya */
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.35),
      0 5px 0 -1px var(--edge),
      0 18px 28px -14px rgb(15 40 90 / 0.45);
    transition:
      transform 0.25s ease-out,
      box-shadow 0.25s ease-out;
  }

  .store-scene:hover .store-card {
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.45),
      0 6px 0 -1px var(--edge),
      0 28px 36px -16px rgb(15 40 90 / 0.55);
  }

  .store-card:active {
    transform: translateY(3px);
  }

  .store-card:focus-visible {
    outline: 2px solid var(--login-link);
    outline-offset: 4px;
  }

  [data-theme='dark'] .store-card {
    --edge: color-mix(in srgb, var(--login-link) 38%, #0b1220);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 5px 0 -1px var(--edge),
      0 18px 28px -12px rgb(0 0 0 / 0.8);
  }

  /* Kursor kelganda qatlamlar kartadan ko'tariladi — parallaks */
  .store-card__qr {
    width: 70px;
    height: 70px;
    box-shadow: 0 8px 16px -8px rgb(15 40 90 / 0.5);
  }

  .store-card__qr,
  .store-card__info {
    transition: transform 0.25s ease-out;
  }

  .store-scene:hover .store-card__qr {
    transform: translateZ(26px);
  }

  .store-scene:hover .store-card__info {
    transform: translateZ(18px);
  }

  .store-card__glare {
    background: radial-gradient(circle at var(--gx, 50%) var(--gy, 0%), rgb(255 255 255 / 0.4), transparent 55%);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.25s ease-out;
  }

  .store-scene:hover .store-card__glare {
    opacity: 0.6;
  }

  @media (prefers-reduced-motion: reduce) {
    .store-card,
    .store-card__qr,
    .store-card__info,
    .store-card__glare {
      transition: none;
    }
  }
</style>
