<script setup>
  /**
   * Figma "Frame 2147226629" (node 3257:112495) — 140px balandlikdagi 3 banner.
   *
   * HOZIRCHA STATIK: bannerlar uchun consumer API'si yo'q (mobil API ro'yxatida
   * ham banner endpoint'i yo'q). Rasmlar maketdan eksport qilingan va
   * `src/assets/images/home/` da yotadi.
   *
   * API ulanganda faqat shu `BANNERS` massivi store'dan keladigan ro'yxatga
   * almashadi — shablon o'zgarmaydi (`image` va ixtiyoriy `gradient` maydonlari
   * bir xil qoladi).
   */
  import appBanner from '@/assets/images/home/banner-app.png'
  // Mustaqillik banneri (banner-independence.jpg) o'rniga — Yangi yil 2027.
  import newYearBanner from '@/assets/images/home/banner-new-year.webp'
  import BannerFireworks from '@/components/effects/BannerFireworks.vue'
  import railwayDayBanner from '@/assets/images/home/banner-railway-day.jpg'
  import YearReviewBanner from './yearReview/YearReviewBanner.vue'
  import { useAccountStore } from '@/store/modules/index.js'
  import { useAppSetting } from '@/utils/AppSetting.js'

  // «2026-yil yakunlari» (DAS-22522) banneri; false qilinsa, o'rniga «Temiryo'lchilar kuni» chiqadi
  const SHOW_YEAR_REVIEW = true
  const YearReview = defineAsyncComponent(() => import('./yearReview/YearReview.vue'))
  const YearReviewInvite = defineAsyncComponent(() => import('./yearReview/YearReviewInvite.vue'))

  // Taklif oynasi har foydalanuvchiga bir marta ('later'), banner esa slaydlar ochilmaguncha qimirlaydi ('seen').
  // Kalitda faqat id bor: bitta kompyuterda bir necha kishi ishlaydi
  const accountStore = useAccountStore()
  const inviteKey = () => {
    const userId = accountStore.account?.id ?? localStorage.getItem(useAppSetting.accountUserId)
    return userId ? `${useAppSetting.yearReviewInviteKey}:${userId}` : null
  }
  const inviteState = ref(inviteKey() && localStorage.getItem(inviteKey()))
  const showInvite = ref(SHOW_YEAR_REVIEW && !!inviteKey() && !inviteState.value)
  const endInvite = (state) => {
    showInvite.value = false
    inviteState.value = state
    if (inviteKey()) localStorage.setItem(inviteKey(), state)
  }

  const BANNERS = [
    {
      key: 'app',
      image: appBanner,
      alt: 'HRM PRO mobil ilovasi',
      // Maketda birinchi banner shaffof PNG bo'lib, ostida gradient turadi
      // va rasm kartaga to'liq cho'zilmaydi (balandligi 94.2%, yuqoridan 2.9%).
      gradient: true
    },
    {
      key: 'new-year',
      image: newYearBanner,
      alt: 'Yangi yilingiz bilan! 2027',
      // Ustida uzluksiz salyut (BannerFireworks)
      fireworks: true
    },
    SHOW_YEAR_REVIEW
      ? { key: 'year-review' }
      : { key: 'railway-day', image: railwayDayBanner, alt: "Temiryo'lchilar kuni muborak" }
  ]

  /**
   * Bannerga bosilganda umumiy rasm ko'ruvchisi (`UIImageViewer`, `HelperLayout`
   * da global mount qilingan) ochiladi — kichik matnlarni kattalashtirib o'qish
   * mumkin. Ro'yxatga BARCHA bannerlar beriladi, shuning uchun modal ichida
   * o'q tugmalari bilan ular orasida yurish mumkin. `rounded` — bannerlar burchagi
   * rasmning o'zida chizilgan, ko'ruvchi ham burchaklarni aylantirib ko'rsatadi.
   */
  const images = BANNERS.filter((v) => v.image).map((v) => v.image)
  const yearReviewFrom = ref(null) // banner o'rni; bor bo'lsa «Yil yakunlari» oynasi ochiq
  const openYearReview = (from) => {
    endInvite('seen')
    yearReviewFrom.value = from
  }
  const openBanner = (banner, event) => {
    if (banner.key === 'year-review') {
      openYearReview(event.currentTarget.getBoundingClientRect())
      return
    }
    window.$openViewer?.(images, images.indexOf(banner.image), { rounded: true })
  }
</script>

<template>
  <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    <button
      v-for="banner in BANNERS"
      :key="banner.key"
      type="button"
      class="banner"
      :class="{ 'banner--gradient': banner.gradient }"
      :aria-label="banner.alt ?? $t('yearReview.alt')"
      @click="openBanner(banner, $event)"
    >
      <YearReviewBanner v-if="banner.key === 'year-review'" :nudge="inviteState !== 'seen'" />
      <img
        v-else
        :src="banner.image"
        :alt="banner.alt"
        :class="banner.gradient ? 'banner__art' : 'banner__cover'"
      />
      <BannerFireworks v-if="banner.fireworks" />
    </button>
    <YearReviewInvite v-if="showInvite" @open="openYearReview" @done="endInvite('later')" />
    <YearReview v-if="yearReviewFrom" :from="yearReviewFrom" @close="yearReviewFrom = null" />
  </div>
</template>

<style scoped>
  .banner {
    position: relative;
    display: block;
    width: 100%;
    /* Bannerlar ~3:1 (1024×343). Qat'iy 140px balandlik keng ekranda rasm tepasi va pastini kesardi —
       endi karta rasm nisbatida, hech narsa kesilmaydi. */
    aspect-ratio: 1024 / 343;
    padding: 0;
    overflow: hidden;
    border: 0;
    /* Maketda banner radiusi 24px — kartalardagi 16px dan farq qiladi */
    border-radius: 24px;
    background-color: transparent;
    cursor: pointer;
    /* Bosish mumkinligi sezilib turishi uchun juda yengil ko'tarilish */
    transition: transform 0.2s ease;
  }

  .banner:hover {
    transform: translateY(-2px);
  }

  @media (prefers-reduced-motion: reduce) {
    .banner {
      transition: none;
    }

    .banner:hover {
      transform: none;
    }
  }

  /*
    Birinchi banner shaffof PNG: fon gradienti maketdan (Indigo/100 -> Indigo/200).
    Rang qat'iy yozilgan — rasm och fon uchun chizilgan, shuning uchun tungi
    mavzuda ham o'zgarmaydi.
  */
  .banner--gradient {
    background-image: linear-gradient(109.65deg, #ebf1ff 1.63%, #d3ddff 100%);
  }

  .banner__cover {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .banner__art {
    position: absolute;
    top: 2.9%;
    left: 0;
    width: 100%;
    height: 94.2%;
    object-fit: contain;
  }
</style>
